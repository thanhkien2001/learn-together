import { useState } from "react";
import { Users2, Check, X } from "lucide-react";
import { StreamChat } from "stream-chat";
import { useQuery } from "@tanstack/react-query";
import { getStreamToken } from "../lib/api";
import useAuthUser from "../hooks/useAuthUser";
import toast from "react-hot-toast";
import { getStreamApiKey } from "../lib/streamUtils";

const STREAM_API_KEY = getStreamApiKey();

const GroupInviteNotification = ({ message, onAccept, onDecline }) => {
  const { authUser } = useAuthUser();
  const [processing, setProcessing] = useState(false);
  
  const { data: tokenData } = useQuery({
    queryKey: ["streamToken"],
    queryFn: getStreamToken,
    enabled: !!authUser,
  });

  const handleAccept = async () => {
    if (!tokenData?.token || processing) return;
    
    setProcessing(true);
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

      // Get the group channel and join it
      const groupChannel = client.channel("team", message.custom.group_id);
      await groupChannel.watch();
      
      // Send acceptance message to the group
      await groupChannel.sendMessage({
        text: `${authUser.fullName} đã tham gia nhóm! 🎉`
      });

      toast.success(`Đã tham gia nhóm "${message.custom.group_name}"!`);
      onAccept && onAccept(message);
    } catch (error) {
      console.error("Lỗi khi tham gia nhóm:", error);
      toast.error("Không thể tham gia nhóm. Vui lòng thử lại.");
    } finally {
      setProcessing(false);
    }
  };

  const handleDecline = () => {
    toast.success("Đã từ chối lời mời nhóm");
    onDecline && onDecline(message);
  };

  return (
    <div className="card bg-base-200 shadow-sm hover:shadow-md transition-shadow">
      <div className="card-body p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="avatar placeholder">
              <div className="bg-primary text-primary-content rounded-full w-12">
                <Users2 className="size-6" />
              </div>
            </div>
            <div>
              <h3 className="font-semibold">Lời mời tham gia nhóm</h3>
              <p className="text-sm text-base-content/70">
                <span className="font-medium">{message.custom.invited_by}</span> đã mời bạn tham gia nhóm{" "}
                <span className="font-medium">"{message.custom.group_name}"</span>
              </p>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              className="btn btn-success btn-sm"
              onClick={handleAccept}
              disabled={processing}
            >
              {processing ? (
                <span className="loading loading-spinner loading-xs"></span>
              ) : (
                <Check className="size-4" />
              )}
              Tham gia
            </button>
            <button
              className="btn btn-error btn-sm"
              onClick={handleDecline}
              disabled={processing}
            >
              <X className="size-4" />
              Từ chối
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GroupInviteNotification;
