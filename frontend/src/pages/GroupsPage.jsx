import { useState, useEffect, useCallback } from "react";
import { Plus, Users2, Settings, UserPlus, Trash2, Edit3, Crown, MessageCircle, Search, CheckSquare } from "lucide-react";
import { StreamChat } from "stream-chat";
import { useQuery } from "@tanstack/react-query";
import { getStreamToken, getUserFriends, createGroup, getGroupByStreamChannelId } from "../lib/api";
import useAuthUser from "../hooks/useAuthUser";
import { useNavigate } from "react-router";
import toast from "react-hot-toast";
import TodoList from "../components/TodoList";
import { getStreamApiKey, isStreamApiKeyConfigured } from "../lib/streamUtils";

const STREAM_API_KEY = getStreamApiKey();

const GroupsPage = () => {
  const { authUser } = useAuthUser();
  const navigate = useNavigate();
  const [chatClient, setChatClient] = useState(null);
  const [groups, setGroups] = useState([]);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showRenameModal, setShowRenameModal] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [newGroupName, setNewGroupName] = useState("");
  const [renameGroupName, setRenameGroupName] = useState("");
  const [loading, setLoading] = useState(true);
  const [friendSearch, setFriendSearch] = useState("");
  const [selectedFriends, setSelectedFriends] = useState([]);
  const [showMembersModal, setShowMembersModal] = useState(false);
  const [groupMembers, setGroupMembers] = useState([]);
  const [showTodoList, setShowTodoList] = useState(false);
  const [selectedGroupForTodo, setSelectedGroupForTodo] = useState(null);
  const [groupMappings, setGroupMappings] = useState(() => {
    // Load group mappings from localStorage on component mount
    try {
      const saved = localStorage.getItem('groupMappings');
      return saved ? JSON.parse(saved) : {};
    } catch (error) {
      console.error('Error loading group mappings from localStorage:', error);
      return {};
    }
  }); // Maps streamChannelId to database group

  const { data: tokenData } = useQuery({
    queryKey: ["streamToken"],
    queryFn: getStreamToken,
    enabled: !!authUser,
  });

  const { data: friends = [] } = useQuery({
    queryKey: ["friends"],
    queryFn: getUserFriends,
    enabled: !!authUser,
  });

  // Function to update group mappings and save to localStorage
  const updateGroupMappings = (newMappings) => {
    setGroupMappings(newMappings);
    try {
      localStorage.setItem('groupMappings', JSON.stringify(newMappings));
    } catch (error) {
      console.error('Error saving group mappings to localStorage:', error);
    }
  };

  // Load user's group channels
  const loadUserGroups = useCallback(async (client) => {
    if (!client || !authUser) return;
    
    try {
      // Ensure client is connected before querying
      if (!client.user) {
        console.log("Client not connected, skipping group load");
        return;
      }

      const filter = {
        type: 'team',
        members: { $in: [authUser._id] }
      };
      
      const sort = { last_message_at: -1 };
      const options = { limit: 30 };
      
      const channels = await client.queryChannels(filter, sort, options);
      
      const groupData = await Promise.all(channels.map(async (channel) => {
        try {
          // Ensure channel state is loaded
          if (!channel.state.members) {
            await channel.watch();
          }
          
          return {
            id: channel.id,
            name: channel.data.name || 'Nhóm không tên',
            members: Object.keys(channel.state.members || {}).length,
            isOwner: channel.data.created_by?.id === authUser._id,
            createdAt: channel.data.created_at,
            channel: channel
          };
        } catch (channelError) {
          console.error(`Lỗi khi tải channel ${channel.id}:`, channelError);
          return null;
        }
      }));
      
      // Filter out null channels (failed to load)
      const validGroups = groupData.filter(group => group !== null);
      setGroups(validGroups);

      // Load database group mappings for existing channels
      const mappings = {};
      for (const group of validGroups) {
        try {
          const dbGroup = await getGroupByStreamChannelId(group.id);
          mappings[group.id] = dbGroup;
        } catch (error) {
          console.log(`No database group found for channel ${group.id} - will create when needed`);
          // Don't create groups here, let them be created on-demand when user clicks Tasks
        }
      }
      updateGroupMappings(mappings);
    } catch (error) {
      console.error("Lỗi khi tải danh sách nhóm:", error);
      toast.error("Không thể tải danh sách nhóm");
      setGroups([]); // Set empty array on error
    }
  }, [authUser]);

  // Initialize StreamChat client
  useEffect(() => {
    let isMounted = true;
    
    const initChat = async () => {
      if (!tokenData?.token || !authUser) {
        setLoading(false);
        return;
      }

      // Check if Stream API key is configured
      if (!isStreamApiKeyConfigured() || !STREAM_API_KEY) {
        console.error("Stream API key chưa được cấu hình. Vui lòng kiểm tra file .env");
        toast.error("Stream API key chưa được cấu hình. Vui lòng cập nhật VITE_STREAM_API_KEY trong file .env");
        setLoading(false);
        return;
      }

      try {
        const client = StreamChat.getInstance(STREAM_API_KEY);
        
        // Disconnect if already connected as different user
        if (client.user && client.user.id !== authUser._id) {
          await client.disconnectUser();
        }
        
        // Only connect if not already connected as the same user
        if (!client.user || client.user.id !== authUser._id) {
          await client.connectUser(
            {
              id: authUser._id,
              name: authUser.fullName,
              image: authUser.profilePic,
            },
            tokenData.token
          );
        }

        if (isMounted) {
          setChatClient(client);
          await loadUserGroups(client);
        }
      } catch (error) {
        console.error("Lỗi khi khởi tạo chat:", error);
        const errorMessage = error.message || JSON.stringify(error);
        if (errorMessage.includes("api_key not valid") || errorMessage.includes("api_key")) {
          toast.error("Stream API key không hợp lệ. Vui lòng kiểm tra lại cấu hình.");
        } else {
          toast.error("Không thể kết nối Stream Chat. Vui lòng thử lại.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    initChat();
    
    return () => {
      isMounted = false;
    };
  }, [tokenData, authUser, loadUserGroups]);

  const handleCreateGroup = async () => {
    if (!newGroupName.trim() || !chatClient) return;

    try {
      const channelId = `group-${Date.now()}-${authUser._id}`;
      
      // Create Stream Chat channel
      const channel = chatClient.channel('team', channelId, {
        name: newGroupName.trim(),
        members: [authUser._id],
        created_by: { id: authUser._id }
      });

      await channel.create();

      // Create database group
      const groupData = {
        name: newGroupName.trim(),
        description: "",
        streamChannelId: channelId,
        memberIds: [] // The owner is automatically added in the backend
      };

      const dbGroup = await createGroup(groupData);
      
      // Store the mapping
      updateGroupMappings({
        ...groupMappings,
        [channelId]: dbGroup
      });

      await loadUserGroups(chatClient);
      
      setNewGroupName("");
      setShowCreateModal(false);
      toast.success("Tạo nhóm thành công!");
    } catch (error) {
      console.error("Lỗi khi tạo nhóm:", error);
      toast.error("Không thể tạo nhóm. Vui lòng thử lại.");
    }
  };

  const handleDeleteGroup = async (group) => {
    if (!window.confirm("Bạn có chắc chắn muốn xóa nhóm này không?")) return;

    try {
      await group.channel.delete();
      await loadUserGroups(chatClient);
      toast.success("Xóa nhóm thành công!");
    } catch (error) {
      console.error("Lỗi khi xóa nhóm:", error);
      toast.error("Không thể xóa nhóm. Vui lòng thử lại.");
    }
  };

  const handleRenameGroup = async () => {
    if (!renameGroupName.trim() || !selectedGroup) return;

    try {
      await selectedGroup.channel.updatePartial({
        set: {
          name: renameGroupName.trim()
        }
      });
      
      await loadUserGroups(chatClient);
      setRenameGroupName("");
      setShowRenameModal(false);
      setSelectedGroup(null);
      toast.success("Đổi tên nhóm thành công!");
    } catch (error) {
      console.error("Lỗi khi đổi tên nhóm:", error);
      toast.error("Không thể đổi tên nhóm. Vui lòng thử lại.");
    }
  };

  const handleInviteMember = async () => {
    if (selectedFriends.length === 0 || !selectedGroup) return;

    try {
      const memberIds = selectedFriends.map(friend => friend._id);
      
      // Send invitation messages to each friend
      for (const friend of selectedFriends) {
        const inviteMessage = {
          text: `🎉 Bạn đã được mời tham gia nhóm "${selectedGroup.name}"! Người mời: ${authUser.fullName}`,
          custom: {
            type: 'group_invitation',
            group_id: selectedGroup.id,
            group_name: selectedGroup.name,
            invited_by: authUser.fullName,
            invited_by_id: authUser._id
          }
        };
        
        // Create a direct message channel to send invitation
        const dmChannelId = [authUser._id, friend._id].sort().join("-");
        const dmChannel = chatClient.channel("messaging", dmChannelId, {
          members: [authUser._id, friend._id],
        });
        
        await dmChannel.watch();
        await dmChannel.sendMessage(inviteMessage);
      }
      
      // Add members to the group (they can join immediately or later)
      await selectedGroup.channel.addMembers(memberIds);
      await loadUserGroups(chatClient);
      
      setSelectedFriends([]);
      setFriendSearch("");
      setShowInviteModal(false);
      setSelectedGroup(null);
      toast.success(`Đã gửi lời mời đến ${selectedFriends.length} bạn bè!`);
    } catch (error) {
      console.error("Lỗi khi mời thành viên:", error);
      toast.error("Không thể mời thành viên. Vui lòng thử lại.");
    }
  };

  const toggleFriendSelection = (friend) => {
    setSelectedFriends(prev => {
      const isSelected = prev.find(f => f._id === friend._id);
      if (isSelected) {
        return prev.filter(f => f._id !== friend._id);
      } else {
        return [...prev, friend];
      }
    });
  };

  const filteredFriends = friends.filter(friend => 
    friend.fullName.toLowerCase().includes(friendSearch.toLowerCase()) &&
    !selectedGroup?.channel?.state?.members?.[friend._id] // Don't show friends already in group
  );

  const openRenameModal = (group) => {
    setSelectedGroup(group);
    setRenameGroupName(group.name);
    setShowRenameModal(true);
  };

  const openInviteModal = (group) => {
    setSelectedGroup(group);
    setShowInviteModal(true);
  };

  const openMembersModal = async (group) => {
    setSelectedGroup(group);
    try {
      // Get channel members
      const channel = group.channel;
      await channel.watch();
      
      const members = Object.values(channel.state.members).map(member => ({
        id: member.user.id,
        name: member.user.name,
        image: member.user.image,
        isOwner: channel.data.created_by?.id === member.user.id
      }));
      
      setGroupMembers(members);
      setShowMembersModal(true);
    } catch (error) {
      console.error("Lỗi khi tải danh sách thành viên:", error);
      toast.error("Không thể tải danh sách thành viên");
    }
  };

  const handleRemoveMember = async (memberId) => {
    if (!selectedGroup || !chatClient) return;
    
    try {
      const channel = selectedGroup.channel;
      
      // Remove member from channel
      await channel.removeMembers([memberId]);
      
      // Update local state
      setGroupMembers(prev => prev.filter(member => member.id !== memberId));
      
      // Refresh groups to update member count
      await loadUserGroups(chatClient);
      
      toast.success("Đã xóa thành viên khỏi nhóm");
    } catch (error) {
      console.error("Lỗi khi xóa thành viên:", error);
      toast.error("Không thể xóa thành viên khỏi nhóm");
    }
  };

  const openChatGroup = async (group) => {
    try {
      // Ensure the group channel is properly initialized before navigation
      if (chatClient && group.channel) {
        await group.channel.watch();
      }
      navigate(`/chat/${group.id}`);
    } catch (error) {
      console.error("Lỗi khi mở chat nhóm:", error);
      toast.error("Không thể mở chat nhóm. Vui lòng thử lại.");
    }
  };

  const openTodoList = async (group) => {
    try {
      // Get the database group for this Stream Chat channel
      let dbGroup = groupMappings[group.id];
      
      if (!dbGroup) {
        try {
          // Try to fetch from API if not in cache
          console.log("Looking for database group with streamChannelId:", group.id);
          console.log("Current user:", authUser);
          dbGroup = await getGroupByStreamChannelId(group.id);
          console.log("Found database group:", dbGroup);
        } catch (error) {
          // If group doesn't exist in database, create it
          console.log("Creating database group for existing Stream Chat channel:", group.id);
          try {
            const groupData = {
              name: group.name,
              description: "",
              streamChannelId: group.id,
              memberIds: [] // The owner is automatically added in the backend
            };
            
            dbGroup = await createGroup(groupData);
            console.log("Created database group:", dbGroup);
          } catch (createError) {
            // If group already exists, try to fetch it
            if (createError.response?.status === 400 && 
                createError.response?.data?.message?.includes("already exists")) {
              console.log("Group already exists, fetching it...");
              dbGroup = await getGroupByStreamChannelId(group.id);
              console.log("Found existing group:", dbGroup);
            } else {
              throw createError;
            }
          }
        }
        
        updateGroupMappings({
          ...groupMappings,
          [group.id]: dbGroup
        });
      }

      // Fetch group members from Stream Chat
      let members = [];
      try {
        const channel = group.channel;
        await channel.watch();
        
        members = Object.values(channel.state.members).map(member => ({
          _id: member.user.id,
          fullName: member.user.name,
          profilePic: member.user.image,
          email: member.user.email || '',
          role: channel.data.created_by?.id === member.user.id ? 'admin' : 'member',
          isOwner: channel.data.created_by?.id === member.user.id
        }));
        
        console.log("Fetched group members from Stream Chat:", members);
      } catch (memberError) {
        console.error("Error fetching group members:", memberError);
        // Continue with empty members array
      }

      setSelectedGroupForTodo({
        ...group,
        dbGroupId: dbGroup._id,
        members: members
      });
      setShowTodoList(true);
    } catch (error) {
      console.error("Error getting group:", error);
      console.error("Error details:", error.response?.data);
      console.error("Error status:", error.response?.status);
      
      if (error.response?.status === 401) {
        toast.error("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
      } else if (error.response?.status === 404) {
        toast.error("Không tìm thấy nhóm trong cơ sở dữ liệu. Đang tạo nhóm mới...");
        // Try to create the group
        try {
          // Get all Stream Chat members to add to database group
          const channel = group.channel;
          await channel.watch();
          const streamMembers = Object.values(channel.state.members);
          const memberIds = streamMembers
            .filter(member => member.user.id !== authUser.id) // Exclude current user (owner)
            .map(member => member.user.id);
          
          const groupData = {
            name: group.name,
            description: "",
            streamChannelId: group.id,
            memberIds: memberIds // Include all Stream Chat members
          };
          
          const dbGroup = await createGroup(groupData);
          console.log("Created database group:", dbGroup);
          
          updateGroupMappings({
            ...groupMappings,
            [group.id]: dbGroup
          });

          setSelectedGroupForTodo({
            ...group,
            dbGroupId: dbGroup._id
          });
          setShowTodoList(true);
          return;
        } catch (createError) {
          console.error("Error creating group:", createError);
          
          // If group already exists, try to fetch it again
          if (createError.response?.status === 400 && 
              createError.response?.data?.message?.includes("already exists")) {
            console.log("Group already exists, fetching it...");
            try {
              const existingGroup = await getGroupByStreamChannelId(group.id);
              console.log("Found existing group:", existingGroup);
              
              updateGroupMappings({
                ...groupMappings,
                [group.id]: existingGroup
              });

              setSelectedGroupForTodo({
                ...group,
                dbGroupId: existingGroup._id
              });
              setShowTodoList(true);
              return;
            } catch (fetchError) {
              console.error("Error fetching existing group:", fetchError);
              toast.error("Không thể tải thông tin nhóm. Vui lòng thử lại.");
            }
          } else {
            toast.error("Không thể tạo nhóm. Vui lòng thử lại.");
          }
        }
      } else {
        toast.error("Không thể mở todolist. Vui lòng thử lại.");
      }
    }
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="p-6 border-b border-base-300 bg-base-100">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Users2 className="size-8 text-primary" />
            <div>
              <h1 className="text-2xl font-bold">Nhóm của tôi</h1>
              <p className="text-base-content/70">Quản lý và tham gia các nhóm</p>
            </div>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="btn btn-primary gap-2"
          >
            <Plus className="size-4" />
            Tạo nhóm mới
          </button>
        </div>
      </div>

      {/* Groups List */}
      <div className="flex-1 overflow-y-auto p-6">
        {loading ? (
          <div className="text-center py-12">
            <div className="loading loading-spinner loading-lg"></div>
            <p className="mt-4 text-base-content/70">Đang tải danh sách nhóm...</p>
          </div>
        ) : groups.length === 0 ? (
          <div className="text-center py-12">
            <Users2 className="size-16 mx-auto text-base-content/30 mb-4" />
            <h3 className="text-lg font-semibold mb-2">Chưa có nhóm nào</h3>
            <p className="text-base-content/70 mb-4">
              Tạo nhóm đầu tiên để bắt đầu kết nối với bạn bè và gia đình
            </p>
            <button
              onClick={() => setShowCreateModal(true)}
              className="btn btn-primary gap-2"
            >
              <Plus className="size-4" />
              Tạo nhóm đầu tiên
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {groups.map((group) => (
              <div
                key={group.id}
                className="card bg-base-200 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="card-body">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <h3 className="card-title text-lg">{group.name}</h3>
                      {group.isOwner && (
                        <Crown className="size-4 text-warning" title="Chủ nhóm" />
                      )}
                    </div>
                    <div className="dropdown dropdown-end">
                      <div tabIndex={0} role="button" className="btn btn-ghost btn-sm btn-circle">
                        <Settings className="size-4" />
                      </div>
                      <ul tabIndex={0} className="dropdown-content z-[1] menu p-2 shadow bg-base-100 rounded-box w-52">
                        <li>
                          <button onClick={() => openInviteModal(group)}>
                            <UserPlus className="size-4" />
                            Mời thành viên
                          </button>
                        </li>
                        <li>
                          <button onClick={() => openMembersModal(group)}>
                            <Users2 className="size-4" />
                            Quản lý thành viên
                          </button>
                        </li>
                        {group.isOwner && (
                          <>
                            <li>
                              <button onClick={() => openRenameModal(group)}>
                                <Edit3 className="size-4" />
                                Đổi tên nhóm
                              </button>
                            </li>
                            <li>
                              <button 
                                onClick={() => handleDeleteGroup(group)}
                                className="text-error"
                              >
                                <Trash2 className="size-4" />
                                Xóa nhóm
                              </button>
                            </li>
                          </>
                        )}
                      </ul>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2 text-sm text-base-content/70">
                    <Users2 className="size-4" />
                    <span>{group.members} thành viên</span>
                  </div>
                  
                  <div className="text-xs text-base-content/50">
                    Tạo ngày: {group.createdAt ? new Date(group.createdAt).toLocaleDateString('vi-VN') : 'Không rõ'}
                  </div>
                  
                  <div className="card-actions justify-end mt-4 gap-2">
                    <button 
                      onClick={() => openTodoList(group)}
                      className="btn btn-sm btn-outline gap-2"
                    >
                      <CheckSquare className="size-4" />
                      Tasks
                    </button>
                    <button 
                      onClick={() => openChatGroup(group)}
                      className="btn btn-sm btn-primary gap-2"
                    >
                      <MessageCircle className="size-4" />
                      Mở chat
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Group Modal */}
      {showCreateModal && (
        <div className="modal modal-open">
          <div className="modal-box">
            <h3 className="font-bold text-lg mb-4">Tạo nhóm mới</h3>
            <div className="form-control">
              <label className="label">
                <span className="label-text">Tên nhóm</span>
              </label>
              <input
                type="text"
                placeholder="Nhập tên nhóm..."
                className="input input-bordered w-full"
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleCreateGroup()}
              />
            </div>
            <div className="modal-action">
              <button 
                className="btn btn-ghost" 
                onClick={() => {
                  setShowCreateModal(false);
                  setNewGroupName("");
                }}
              >
                Hủy
              </button>
              <button 
                className="btn btn-primary" 
                onClick={handleCreateGroup}
                disabled={!newGroupName.trim()}
              >
                Tạo nhóm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rename Group Modal */}
      {showRenameModal && (
        <div className="modal modal-open">
          <div className="modal-box">
            <h3 className="font-bold text-lg mb-4">Đổi tên nhóm</h3>
            <div className="form-control">
              <label className="label">
                <span className="label-text">Tên nhóm mới</span>
              </label>
              <input
                type="text"
                placeholder="Nhập tên nhóm mới..."
                className="input input-bordered w-full"
                value={renameGroupName}
                onChange={(e) => setRenameGroupName(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleRenameGroup()}
              />
            </div>
            <div className="modal-action">
              <button 
                className="btn btn-ghost" 
                onClick={() => {
                  setShowRenameModal(false);
                  setRenameGroupName("");
                  setSelectedGroup(null);
                }}
              >
                Hủy
              </button>
              <button 
                className="btn btn-primary" 
                onClick={handleRenameGroup}
                disabled={!renameGroupName.trim()}
              >
                Cập nhật
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Invite Member Modal */}
      {showInviteModal && (
        <div className="modal modal-open">
          <div className="modal-box">
            <h3 className="font-bold text-lg mb-4">Mời thành viên</h3>
            <p className="text-sm text-base-content/70 mb-4">
              Mời bạn bè tham gia nhóm "{selectedGroup?.name}"
            </p>
            {/* Search Friends */}
            <div className="form-control mb-4">
              <label className="label">
                <span className="label-text">Tìm kiếm bạn bè</span>
              </label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 size-4 text-base-content/50" />
                <input
                  type="text"
                  placeholder="Tìm kiếm theo tên..."
                  className="input input-bordered w-full pl-10"
                  value={friendSearch}
                  onChange={(e) => setFriendSearch(e.target.value)}
                />
              </div>
            </div>

            {/* Selected Friends */}
            {selectedFriends.length > 0 && (
              <div className="mb-4">
                <label className="label">
                  <span className="label-text">Đã chọn ({selectedFriends.length})</span>
                </label>
                <div className="flex flex-wrap gap-2">
                  {selectedFriends.map(friend => (
                    <div key={friend._id} className="badge badge-primary gap-2">
                      <img src={friend.profilePic} alt={friend.fullName} className="w-4 h-4 rounded-full" />
                      {friend.fullName}
                      <button 
                        onClick={() => toggleFriendSelection(friend)}
                        className="btn btn-ghost btn-xs"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Friends List */}
            <div className="form-control">
              <label className="label">
                <span className="label-text">Chọn bạn bè để mời</span>
              </label>
              <div className="max-h-60 overflow-y-auto border border-base-300 rounded-lg">
                {filteredFriends.length === 0 ? (
                  <div className="p-4 text-center text-base-content/70">
                    {friends.length === 0 ? "Chưa có bạn bè nào" : "Không tìm thấy bạn bè phù hợp"}
                  </div>
                ) : (
                  filteredFriends.map(friend => {
                    const isSelected = selectedFriends.find(f => f._id === friend._id);
                    return (
                      <div
                        key={friend._id}
                        className={`flex items-center gap-3 p-3 hover:bg-base-200 cursor-pointer border-b border-base-300 last:border-b-0 ${
                          isSelected ? 'bg-primary/10' : ''
                        }`}
                        onClick={() => toggleFriendSelection(friend)}
                      >
                        <div className="avatar">
                          <div className="w-8 rounded-full">
                            <img src={friend.profilePic} alt={friend.fullName} />
                          </div>
                        </div>
                        <div className="flex-1">
                          <p className="font-medium">{friend.fullName}</p>
                        </div>
                        <input
                          type="checkbox"
                          className="checkbox checkbox-primary"
                          checked={!!isSelected}
                          onChange={() => toggleFriendSelection(friend)}
                        />
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <div className="modal-action">
              <button 
                className="btn btn-ghost" 
                onClick={() => {
                  setShowInviteModal(false);
                  setSelectedFriends([]);
                  setFriendSearch("");
                  setSelectedGroup(null);
                }}
              >
                Hủy
              </button>
              <button 
                className="btn btn-primary" 
                onClick={handleInviteMember}
                disabled={selectedFriends.length === 0}
              >
                Mời {selectedFriends.length} bạn bè
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Members Management Modal */}
      {showMembersModal && (
        <div className="modal modal-open">
          <div className="modal-box">
            <h3 className="font-bold text-lg mb-4">Quản lý thành viên</h3>
            <p className="text-sm text-base-content/70 mb-4">
              Thành viên của nhóm "{selectedGroup?.name}"
            </p>
            
            <div className="max-h-60 overflow-y-auto">
              {groupMembers.map((member) => (
                <div key={member.id} className="flex items-center justify-between p-3 border-b border-base-300 last:border-b-0">
                  <div className="flex items-center gap-3">
                    <div className="avatar">
                      <div className="w-10 rounded-full">
                        <img src={member.image || '/default-avatar.png'} alt={member.name} />
                      </div>
                    </div>
                    <div>
                      <p className="font-medium">{member.name}</p>
                      {member.isOwner && (
                        <div className="flex items-center gap-1 text-xs text-warning">
                          <Crown className="size-3" />
                          Chủ nhóm
                        </div>
                      )}
                    </div>
                  </div>
                  
                  {/* Only show remove button if current user is owner and member is not the owner */}
                  {selectedGroup?.isOwner && !member.isOwner && member.id !== authUser._id && (
                    <button
                      onClick={() => {
                        if (window.confirm(`Bạn có chắc muốn xóa ${member.name} khỏi nhóm?`)) {
                          handleRemoveMember(member.id);
                        }
                      }}
                      className="btn btn-error btn-sm"
                    >
                      Xóa
                    </button>
                  )}
                </div>
              ))}
            </div>
            
            <div className="modal-action">
              <button 
                className="btn btn-ghost" 
                onClick={() => {
                  setShowMembersModal(false);
                  setSelectedGroup(null);
                  setGroupMembers([]);
                }}
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TodoList Modal */}
      {showTodoList && selectedGroupForTodo && (
        <div className="modal modal-open">
          <div className="modal-box max-w-6xl w-11/12 h-5/6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-lg">QUẢN LÝ NHIỆM VỤ</h3>
              <button
                onClick={() => {
                  setShowTodoList(false);
                  setSelectedGroupForTodo(null);
                }}
                className="btn btn-ghost btn-sm btn-circle"
              >
                ×
              </button>
            </div>
            <TodoList 
              groupId={selectedGroupForTodo.dbGroupId} 
              groupName={selectedGroupForTodo.name}
              groupMembers={selectedGroupForTodo.members || []}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default GroupsPage;
