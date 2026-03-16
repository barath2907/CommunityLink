import { Link } from "react-router";

interface LogoProps {
    className?: string;
    showText?: boolean;
}

export default function Logo({ className = "", showText = true }: LogoProps) {
    return (
        <Link to="/" className={`flex items-center gap-2 active:opacity-80 transition-opacity ${className}`}>
            {/* We are using a relative path to public/logo.png which the user will provide */}
            <img
                src="/logo.png"
                alt="CommunityLink Logo"
                className="h-10 w-10 object-cover rounded-lg shadow-sm"
                onError={(e) => {
                    // Fallback if logo.png doesn't exist yet
                    const target = e.target as HTMLImageElement;
                    target.style.display = 'none';
                    target.nextElementSibling?.classList.remove('hidden');
                }}
            />
            {/* Fallback Icon if Image Fails to Load */}
            <div className="hidden w-10 h-10 bg-gradient-to-br from-orange-500 to-rose-500 rounded-lg flex items-center justify-center shadow-lg shadow-orange-500/20">
                <span className="text-white font-bold text-lg">CL</span>
            </div>

            {showText && (
                <span className="text-xl md:text-2xl font-bold tracking-tight">
                    <span className="text-[#1E293B]">Community</span>
                    <span className="text-[#F97316]">Link</span>
                </span>
            )}
        </Link>
    );
}
