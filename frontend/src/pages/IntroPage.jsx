import { Link } from "react-router";
import { BackpackIcon, Users, MessageCircle, Video, Globe, ArrowRight } from "lucide-react";

const IntroPage = () => {
  const features = [
    {
      icon: <MessageCircle className="w-8 h-8" />,
      title: "Tin nhắn thời gian thực",
      description: "Trò chuyện với bạn bè và người học ngôn ngữ từ khắp nơi trên thế giới",
    },
    {
      icon: <Video className="w-8 h-8" />,
      title: "Cuộc gọi video",
      description: "Luyện tập hội thoại trực tiếp với video call và screen sharing",
    },
    {
      icon: <Users className="w-8 h-8" />,
      title: "Kết nối toàn cầu",
      description: "Tìm bạn học cùng ngôn ngữ và mở rộng mạng lưới của bạn",
    },
    {
      icon: <Globe className="w-8 h-8" />,
      title: "Trao đổi ngôn ngữ",
      description: "Học ngôn ngữ mới thông qua giao tiếp thực tế và tương tác",
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-base-100 to-base-200" data-theme="forest">
      {/* Hero Section */}
      <div className="container mx-auto px-4 py-12 md:py-20">
        <div className="max-w-6xl mx-auto">
          {/* Logo & Header */}
          <div className="text-center mb-12">
            <div className="flex items-center justify-center gap-3 mb-6">
              <BackpackIcon className="w-12 h-12 md:w-16 md:h-16 text-primary" />
              <span className="text-3xl md:text-5xl font-bold font-mono bg-clip-text text-transparent bg-gradient-to-r from-primary to-secondary tracking-wider">
                HỌC CÙNG NHAU
              </span>
            </div>
            <p className="text-lg md:text-xl text-base-content/70 max-w-2xl mx-auto">
              Nền tảng trao đổi ngôn ngữ - Kết nối, học hỏi và phát triển cùng nhau
            </p>
          </div>

          {/* Main Content */}
          <div className="grid lg:grid-cols-2 gap-12 items-center mb-16">
            {/* Left Side - Text Content */}
            <div className="space-y-8">
              <div>
                <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6">
                  Học ngôn ngữ{" "}
                  <span className="bg-clip-text text-transparent bg-gradient-to-r from-primary to-secondary">
                    cùng bạn bè
                  </span>
                </h1>
                <p className="text-lg md:text-xl text-base-content/80 leading-relaxed">
                  Tham gia cộng đồng học ngôn ngữ lớn nhất. Luyện tập hội thoại, kết bạn và cải thiện kỹ năng ngôn ngữ của bạn thông qua giao tiếp thực tế.
                </p>
              </div>

              {/* CTA Buttons */}
              <div className="flex flex-col sm:flex-row gap-4">
                <Link to="/signup" className="btn btn-primary btn-lg flex-1 group">
                  <span>Đăng ký ngay</span>
                  <ArrowRight className="w-5 h-5 ml-2 group-hover:translate-x-1 transition-transform" />
                </Link>
                <Link to="/login" className="btn btn-outline btn-primary btn-lg flex-1">
                  Đăng nhập
                </Link>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-3 gap-4 pt-8 border-t border-base-300">
                <div className="text-center">
                  <div className="text-2xl md:text-3xl font-bold text-primary">1000+</div>
                  <div className="text-sm text-base-content/70">Người dùng</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl md:text-3xl font-bold text-primary">50+</div>
                  <div className="text-sm text-base-content/70">Ngôn ngữ</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl md:text-3xl font-bold text-primary">24/7</div>
                  <div className="text-sm text-base-content/70">Hỗ trợ</div>
                </div>
              </div>
            </div>

            {/* Right Side - Image */}
            <div className="hidden lg:block">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-primary/20 to-secondary/20 rounded-3xl blur-3xl"></div>
                <div className="relative bg-base-100 rounded-3xl p-8 shadow-2xl">
                  <img
                    src="/i.png"
                    alt="Học cùng nhau"
                    className="w-full h-auto rounded-2xl"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Features Section */}
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
            {features.map((feature, index) => (
              <div
                key={index}
                className="card bg-base-100 shadow-lg hover:shadow-xl transition-shadow border border-base-300"
              >
                <div className="card-body">
                  <div className="text-primary mb-4">{feature.icon}</div>
                  <h3 className="card-title text-lg">{feature.title}</h3>
                  <p className="text-base-content/70 text-sm">{feature.description}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Bottom CTA */}
          <div className="text-center bg-gradient-to-r from-primary/10 to-secondary/10 rounded-3xl p-8 md:p-12 border border-primary/20">
            <h2 className="text-2xl md:text-3xl font-bold mb-4">
              Sẵn sàng bắt đầu hành trình học ngôn ngữ?
            </h2>
            <p className="text-base-content/70 mb-8 max-w-2xl mx-auto">
              Tham gia ngay để kết nối với hàng nghìn người học ngôn ngữ từ khắp nơi trên thế giới
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/signup" className="btn btn-primary btn-lg px-8">
                Đăng ký miễn phí
              </Link>
              <Link to="/login" className="btn btn-outline btn-primary btn-lg px-8">
                Đã có tài khoản? Đăng nhập
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default IntroPage;

