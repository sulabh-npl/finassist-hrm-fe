import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuShortcut,
    DropdownMenuTrigger,
    DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { ChevronDown, Home, Briefcase, Settings, LogOut, CalendarDays } from "lucide-react";
import { useNavigate } from "react-router-dom";
// Adjusted import path to match standard project structure
import { useAuth } from "@/providers/auth-provider";
import { useProject } from "@/providers/project-provider";
import { useEffect } from "react";

const ProfileDropdown = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const { dateFormat, setDateFormat } = useProject();

    // DRY abstraction for the avatar URL
    const avatarUrl =
        user?.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${user?.name || "User"}`;

    // navigate to all projects in ctrl ,
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key === ",") {
                e.preventDefault();
                navigate("/dash/projects");
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [navigate]);

    // navigate to profile settings in ctrl /
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "/") {
                e.preventDefault();
                navigate("/dash/profile");
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [navigate]);

    // navigate to home in ctrl h
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "h") {
                e.preventDefault();
                navigate("/");
            }
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [navigate]);

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    variant="outline"
                    className="h-10 gap-2.5 rounded-full border-slate-200 bg-white/50 pl-1.5 pr-3.5 text-sm font-medium text-slate-700 backdrop-blur-md transition-all hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-slate-400 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-200 dark:hover:bg-slate-900 dark:focus-visible:ring-slate-700 [&[data-state=open]>svg:last-child]:rotate-180"
                >
                    <img
                        src={avatarUrl}
                        alt="Profile"
                        className="h-7 w-7 rounded-full object-cover ring-2 ring-white dark:ring-slate-900"
                    />
                    {/* <span className="hidden max-w-[120px] truncate md:inline-block">
                        {user?.name || "Guest User"}
                    </span> */}
                    <ChevronDown className="h-4 w-4 text-slate-400 opacity-70 transition-transform duration-200" />
                </Button>
            </DropdownMenuTrigger>

            <DropdownMenuContent
                align="end"
                sideOffset={8}
                className="w-72 rounded-xl border-slate-200 p-2 shadow-xl backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/90"
            >
                {/* Enterprise Header Card */}
                <DropdownMenuLabel className="font-normal">
                    <div className="flex items-center gap-3 rounded-lg px-1 py-1.5">
                        <img
                            src={avatarUrl}
                            alt="Profile"
                            className="h-10 w-10 rounded-full bg-slate-100 object-cover ring-1 ring-slate-200 dark:bg-slate-800 dark:ring-slate-700"
                        />
                        <div className="flex flex-col space-y-0.5">
                            <p className="text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                                {user?.name || "Guest User"}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                {user?.email || "user@example.com"}
                            </p>
                        </div>
                    </div>
                </DropdownMenuLabel>

                <DropdownMenuSeparator className="my-1 bg-slate-100 dark:bg-slate-800" />

                {/* Premium Date Format Selector (Segmented Control) */}
                <div className="px-2 py-1.5">
                    <div className="flex items-center justify-between rounded-lg bg-slate-50 p-1.5 ring-1 ring-inset ring-slate-200/50 dark:bg-slate-900/50 dark:ring-slate-800">
                        <div className="flex items-center gap-2 pl-1.5 text-sm text-slate-600 dark:text-slate-400">
                            <CalendarDays className="h-4 w-4" />
                            <span className="font-medium">Calendar</span>
                        </div>
                        <div className="flex items-center rounded-md bg-slate-200/50 p-0.5 dark:bg-slate-800">
                            <button
                                onClick={(e) => {
                                    e.preventDefault(); // Prevents menu from closing
                                    setDateFormat("AD");
                                }}
                                className={`relative rounded-sm px-3 py-1 text-sm font-medium transition-all duration-200 ${
                                    dateFormat === "AD"
                                        ? "bg-[#004D40] text-white"
                                        : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                                }`}
                            >
                                AD
                            </button>
                            <button
                                onClick={(e) => {
                                    e.preventDefault(); // Prevents menu from closing
                                    setDateFormat("BS");
                                }}
                                className={`relative rounded-sm px-3 py-1 text-sm font-medium transition-all duration-200 ${
                                    dateFormat === "BS"
                                        ? "bg-[#004D40] text-white"
                                        : "text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                                }`}
                            >
                                BS
                            </button>
                        </div>
                    </div>
                </div>

                <DropdownMenuSeparator className="my-1 bg-slate-100 dark:bg-slate-800" />

                {/* Primary Actions */}
                <DropdownMenuGroup>
                    <DropdownMenuItem
                        className="cursor-pointer gap-3 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors focus:bg-slate-100 dark:focus:bg-slate-800"
                        onSelect={() => navigate("/")}
                    >
                        <Home className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                        <span>Home</span>
                        <DropdownMenuShortcut className="opacity-60">⌘ H</DropdownMenuShortcut>
                    </DropdownMenuItem>

                    <DropdownMenuItem
                        className="cursor-pointer gap-3 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors focus:bg-slate-100 dark:focus:bg-slate-800"
                        onSelect={() => navigate("/dash/projects")}
                    >
                        <Briefcase className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                        <span>All Projects</span>
                        <DropdownMenuShortcut className="opacity-60">⌘ ,</DropdownMenuShortcut>
                    </DropdownMenuItem>
                </DropdownMenuGroup>

                <DropdownMenuSeparator className="my-1 bg-slate-100 dark:bg-slate-800" />

                {/* Secondary Actions */}
                <DropdownMenuGroup>
                    <DropdownMenuItem
                        className="cursor-pointer gap-3 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors focus:bg-slate-100 dark:focus:bg-slate-800"
                        onSelect={() => navigate("/dash/profile")}
                    >
                        <Settings className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                        <span>Profile Settings</span>
                        <DropdownMenuShortcut className="opacity-60">⌘ /</DropdownMenuShortcut>
                    </DropdownMenuItem>
                </DropdownMenuGroup>

                <DropdownMenuSeparator className="my-1 bg-slate-100 dark:bg-slate-800" />

                {/* Destructive Action */}
                <DropdownMenuItem
                    className="cursor-pointer gap-3 rounded-lg px-2.5 py-2 text-sm font-medium text-rose-600 transition-colors focus:bg-rose-50 focus:text-rose-700 dark:text-rose-500 dark:focus:bg-rose-950/50 dark:focus:text-rose-400"
                    onSelect={() => navigate("/auth/logout")}
                >
                    <LogOut className="h-4 w-4" />
                    <span>Log out</span>
                    <DropdownMenuShortcut className="text-rose-600/60 dark:text-rose-500/60">
                        ⇧⌘Q
                    </DropdownMenuShortcut>
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    );
};

export default ProfileDropdown;
