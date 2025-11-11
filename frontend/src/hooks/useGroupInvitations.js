import { useState, useEffect } from "react";
import { StreamChat } from "stream-chat";
import { useQuery } from "@tanstack/react-query";
import { getStreamToken } from "../lib/api";
import useAuthUser from "./useAuthUser";
import { getStreamApiKey, isStreamApiKeyConfigured } from "../lib/streamUtils";

const STREAM_API_KEY = getStreamApiKey();

const useGroupInvitations = () => {
  const { authUser } = useAuthUser();
  const [invitations, setInvitations] = useState([]);
  const [loading, setLoading] = useState(true);

  const { data: tokenData } = useQuery({
    queryKey: ["streamToken"],
    queryFn: getStreamToken,
    enabled: !!authUser,
  });

  useEffect(() => {
    const loadInvitations = async () => {
      if (!tokenData?.token || !authUser) return;

      // Check if Stream API key is configured
      if (!isStreamApiKeyConfigured() || !STREAM_API_KEY) {
        console.warn("Stream API key chưa được cấu hình. Bỏ qua việc tải lời mời nhóm.");
        setLoading(false);
        return;
      }

      try {
        const client = StreamChat.getInstance(STREAM_API_KEY);
        
        await client.connectUser(
          {
            id: authUser._id,
            name: authUser.fullName,
            image: authUser.profilePic,
          },
          tokenData.token
        );

        // Get all messaging channels where user is a member
        const filter = {
          type: 'messaging',
          members: { $in: [authUser._id] }
        };
        
        const sort = { last_message_at: -1 };
        const channels = await client.queryChannels(filter, sort);
        
        const groupInvites = [];
        
        // Check each channel for group invitation messages
        for (const channel of channels) {
          const messages = await channel.query({
            messages: { limit: 50 }
          });
          
          const inviteMessages = messages.messages.filter(msg => 
            msg.custom?.type === 'group_invitation' && 
            msg.user?.id !== authUser._id && // Not sent by current user
            !msg.deleted_at // Not deleted
          );
          
          groupInvites.push(...inviteMessages);
        }
        
        setInvitations(groupInvites);
      } catch (error) {
        console.error("Lỗi khi tải lời mời nhóm:", error);
        const errorMessage = error.message || JSON.stringify(error);
        if (errorMessage.includes("api_key not valid") || errorMessage.includes("api_key")) {
          console.error("Stream API key không hợp lệ. Vui lòng kiểm tra lại cấu hình.");
        }
      } finally {
        setLoading(false);
      }
    };

    loadInvitations();
  }, [tokenData, authUser]);

  const removeInvitation = (messageId) => {
    setInvitations(prev => prev.filter(inv => inv.id !== messageId));
  };

  return {
    invitations,
    loading,
    removeInvitation
  };
};

export default useGroupInvitations;
