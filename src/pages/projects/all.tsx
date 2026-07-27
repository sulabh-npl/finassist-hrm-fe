import { useEffect, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
    Building2,
    Calendar,
    Globe,
    ShieldCheck,
    ArrowRight,
    Search,
    UserCheck,
    Star,
    Plus,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { ListProjectsAPI } from "./api";
import type { ProjectAccess } from "../../types/project";
import { useAuth } from "@/providers/auth-provider";
import { UpdateProfileAPI } from "../auth/api";
import { toast } from "sonner";
import { formatDate } from "@/utils/date";

export default function ProjectsPage() {
    const { user, refreshUser } = useAuth();
    const [projects, setProjects] = useState<ProjectAccess[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [favoriteProjectId, setFavoriteProjectId] = useState<string | undefined>(
        user?.defaultProjectId,
    );

    // Pin the default/favourite project to the top of the grid.
    // Uses findIndex + unshift instead of a sort comparator to be unambiguous:
    // we simply move the matching card to index 0; all others keep their API order.
    const sortedProjects = useMemo(() => {
        if (!favoriteProjectId) return projects;
        const idx = projects.findIndex((p) => p.projectId === favoriteProjectId);
        if (idx <= 0) return projects; // already first or not found — no change
        const reordered = [...projects];
        const [fav] = reordered.splice(idx, 1);
        reordered.unshift(fav);
        return reordered;
    }, [projects, favoriteProjectId]);

    useEffect(() => {
        document.title = "Projects | Fin-Assist";
        fetchProjects();
        return () => {
            document.title = "Fin-Assist";
        };
    }, []);

    useEffect(() => {
        setFavoriteProjectId(user?.defaultProjectId);
    }, [user?.defaultProjectId]);

    const fetchProjects = async () => {
        try {
            setIsLoading(true);
            setError(null);
            const data = await ListProjectsAPI();
            setProjects(data);
        } catch (err: unknown) {
            const msg =
                (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
                "Failed to load projects";
            setError(msg);
            toast.error(msg);
        } finally {
            setIsLoading(false);
        }
    };

    const handleToggleFavorite = async (projectId: string) => {
        const currentFavoriteId = favoriteProjectId;
        const isUnmarking = currentFavoriteId === projectId;
        const nextFavoriteId = isUnmarking ? undefined : projectId;

        try {
            setFavoriteProjectId(nextFavoriteId);

            await UpdateProfileAPI({
                defaultProjectId: nextFavoriteId ?? "",
            });

            await refreshUser();
            toast.success(isUnmarking ? "Favorite project removed." : "Favorite project updated.");
        } catch (err: unknown) {
            setFavoriteProjectId(currentFavoriteId);
            toast.error(
                (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
                "Unable to update favorite project.",
            );
        }
    };

    return (
        <div className="container mx-auto space-y-6 sm:space-y-8">
            <div className="relative rounded-xl sm:rounded-2xl bg-gradient-to-r from-[#1f2a44] to-[#0f766e] p-4 sm:p-6 md:p-8 overflow-hidden">
                <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wMyI+PHBhdGggZD0iTTM2IDE4YzMuMzE0IDAgNi0yLjY4NiA2LTZWMGM0LjQxOCAwIDgtMy41ODIgOC04aC0yYzAgMy4zMTQtMi42ODYgNi02IDZzLTYtMi42ODYtNi02SDM2eiIvPjwvZz48L2c+PC9zdmc+')] opacity-50" />
                <div className="relative flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4">
                    <div className="space-y-1.5 sm:space-y-2">
                        <div className="flex items-center gap-2.5 sm:gap-3">
                            <div className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-lg sm:rounded-xl bg-white/15 backdrop-blur-sm border border-white/20">
                                <Building2 className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
                            </div>
                            <h1 className="text-xl sm:text-2xl md:text-3xl font-bold tracking-tight text-white">
                                Projects
                            </h1>
                        </div>
                        <p className="text-white/70 text-xs sm:text-sm max-w-xl leading-relaxed">
                            Manage your workspaces, view access levels, and collaborate across
                            teams.
                        </p>
                    </div>
                    {(user?.role === "ADMIN" || user?.role === "SUPER_ADMIN") && (
                        <div className="w-full sm:w-auto">
                            <Link
                                to="/dash/projects/new"
                                className="flex items-center justify-center w-full sm:w-auto py-2 px-4 bg-white text-[#0f766e] hover:bg-white/95 rounded-lg text-xs sm:text-sm font-semibold shadow-sm transition-all"
                            >
                                <Plus className="mr-1.5 h-4 w-4 shrink-0" />
                                <span className="hidden sm:inline">Create new Project</span>
                                <span className="sm:hidden">Create Project</span>
                            </Link>
                        </div>
                    )}
                </div>
            </div>

            {error ? (
                <div className="flex flex-col items-center justify-center min-h-[400px] border border-dashed border-red-200 rounded-lg bg-red-50/10 px-4 text-center">
                    <div className="bg-red-100 p-3 sm:p-4 rounded-full mb-3 sm:mb-4">
                        <Plus className="h-6 w-6 sm:h-8 sm:w-8 text-red-600 rotate-45" />
                    </div>
                    <h3 className="text-lg sm:text-xl font-semibold mb-2 text-red-900">
                        Unable to load projects
                    </h3>
                    <p className="text-sm sm:text-base text-red-700/80 max-w-sm mb-6">{error}</p>
                    <Button
                        variant="outline"
                        onClick={() => fetchProjects()}
                        className="border-red-200 text-red-700 hover:bg-red-50"
                    >
                        Try again
                    </Button>
                </div>
            ) : isLoading ? (
                <div className="grid gap-4 sm:gap-6 md:grid-cols-2 xl:grid-cols-3">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <ProjectCardSkeleton key={i} />
                    ))}
                </div>
            ) : projects.length > 0 ? (
                <div className="grid gap-4 sm:gap-6 md:grid-cols-2 xl:grid-cols-3">
                    {sortedProjects.map((acc) => {
                        if (!acc.project) return null;
                        return (
                            <Card
                                key={acc.id}
                                className="group h-full border-slate-200/60 hover:border-primary/30 hover:shadow-xl hover:shadow-primary/5 transition-all duration-300 overflow-hidden flex flex-col"
                            >
                                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 sm:pb-4 pt-4 sm:pt-6 px-4 sm:px-6">
                                    <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                                        <ProjectAvatar
                                            src={acc.project.logo}
                                            name={acc.project.name}
                                        />
                                        <div className="truncate">
                                            <h3 className="text-base sm:text-lg font-bold tracking-tight truncate group-hover:text-primary transition-colors">
                                                {acc.project.name}
                                            </h3>
                                            <div className="flex items-center gap-2 mt-0.5 sm:mt-1">
                                                <Calendar className="h-3 w-3 text-muted-foreground" />
                                                <span className="text-[10px] sm:text-xs text-muted-foreground font-medium">
                                                    Updated {formatDate(acc.project.updatedAt)}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-muted-foreground hover:text-yellow-500 transition-colors shrink-0"
                                        onClick={() => {
                                            if (acc.project?.id) {
                                                handleToggleFavorite(acc.projectId);
                                            }
                                        }}
                                        disabled={isLoading}
                                    >
                                        <Star
                                            className={`h-4 w-4 ${user?.defaultProjectId === acc.project?.id
                                                    ? "fill-yellow-500 text-yellow-500"
                                                    : ""
                                                }`}
                                        />
                                    </Button>
                                </CardHeader>

                                <CardContent className="space-y-3 sm:space-y-4 pb-4 sm:pb-6 px-4 sm:px-6">
                                    <p className="text-xs sm:text-sm text-muted-foreground line-clamp-2 min-h-[2.5rem] leading-relaxed">
                                        {acc.project.description ||
                                            "No description provided for this project."}
                                    </p>

                                    {acc.project.domain && (
                                        <div className="flex items-center gap-2 text-xs sm:text-sm text-foreground/80 bg-secondary/40 py-1.5 px-2.5 sm:px-3 rounded-md w-fit">
                                            <Globe className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-muted-foreground shrink-0" />
                                            <span className="font-medium truncate">
                                                {acc.project.domain}
                                            </span>
                                        </div>
                                    )}

                                    <div className="space-y-2 pt-1 sm:pt-2">
                                        <div className="flex items-center gap-1.5 sm:gap-2 text-[10px] sm:text-xs font-medium text-muted-foreground uppercase tracking-wider">
                                            <ShieldCheck className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                                            Access Level
                                        </div>
                                        <div className="flex flex-wrap gap-1.5 sm:gap-2">
                                            <Badge
                                                variant="default"
                                                className="bg-primary/90 hover:bg-primary"
                                            >
                                                <UserCheck className="mr-1 h-3 w-3" />
                                                {acc.accessLevel}
                                            </Badge>
                                        </div>
                                    </div>
                                </CardContent>

                                <CardFooter className="pt-4 px-4 sm:px-6 pb-4 sm:pb-6">
                                    <Button
                                        className="w-full bg-gradient-to-r from-[#1f2a44] to-[#0f766e] text-white hover:from-[#1f2a44]/90 hover:to-[#0f766e]/90 shadow-sm transition-all duration-300 sm:h-auto text-sm"
                                        asChild
                                    >
                                        <Link
                                            to={`/dash/projects/${acc.project.id}`}
                                            className="flex items-center justify-center py-2"
                                        >
                                            <span className="hidden sm:inline">Access project</span>
                                            <span className="sm:hidden">Access</span>
                                            <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                                        </Link>
                                    </Button>
                                </CardFooter>
                            </Card>
                        );
                    })}
                </div>
            ) : (
                <EmptyState query={""} />
            )}
        </div>
    );
}

function ProjectCardSkeleton() {
    return (
        <Card className="h-full border-slate-200/60 flex flex-col">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 sm:pb-4 pt-4 sm:pt-6 px-4 sm:px-6">
                <div className="flex items-center gap-3 sm:gap-4">
                    <Skeleton className="h-10 w-10 sm:h-12 sm:w-12 rounded-lg sm:rounded-xl" />
                    <div className="space-y-2">
                        <Skeleton className="h-5 w-32" />
                        <Skeleton className="h-3 w-24" />
                    </div>
                </div>
                <Skeleton className="h-8 w-8 rounded-md" />
            </CardHeader>
            <CardContent className="space-y-4 pb-4 sm:pb-6 px-4 sm:px-6">
                <div className="space-y-2">
                    <Skeleton className="h-3 w-full" />
                    <Skeleton className="h-3 w-5/6" />
                </div>
                <Skeleton className="h-7 w-24 rounded-md" />
                <div className="space-y-2 pt-1 sm:pt-2">
                    <Skeleton className="h-3 w-20" />
                    <Skeleton className="h-6 w-28 rounded-md" />
                </div>
            </CardContent>
            <CardFooter className="pt-4 px-4 sm:px-6 pb-4 sm:pb-6">
                <Skeleton className="h-10 w-full rounded-md" />
            </CardFooter>
        </Card>
    );
}

function ProjectAvatar({ src, name }: { src?: string | null; name: string }) {
    const [imgError, setImgError] = useState(false);

    return (
        <div className="flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-lg sm:rounded-xl bg-primary/10 text-primary group-hover:scale-110 transition-transform duration-300 overflow-hidden">
            {src && !imgError ? (
                <img
                    src={src}
                    alt={name}
                    className="h-full w-full object-cover"
                    onError={() => setImgError(true)}
                />
            ) : (
                <Building2 className="h-5 w-5 sm:h-6 sm:w-6" />
            )}
        </div>
    );
}

function EmptyState({ query }: { query: string }) {
    if (query) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[250px] sm:min-h-[300px] text-center px-4">
                <div className="bg-muted p-3 sm:p-4 rounded-full mb-3 sm:mb-4">
                    <Search className="h-6 w-6 sm:h-8 sm:w-8 text-muted-foreground" />
                </div>
                <h3 className="text-lg sm:text-xl font-semibold mb-2">No results found</h3>
                <p className="text-sm sm:text-base text-muted-foreground max-w-sm">
                    No projects matching "{query}" were found.
                </p>
            </div>
        );
    }

    return (
        <div className="flex flex-col items-center justify-center min-h-[300px] sm:min-h-[400px] border border-dashed rounded-lg bg-muted/10 px-4">
            <div className="bg-muted p-3 sm:p-4 rounded-full mb-3 sm:mb-4">
                <Building2 className="h-6 w-6 sm:h-8 sm:w-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg sm:text-xl font-semibold mb-2">No projects Found</h3>
            <p className="text-sm sm:text-base text-muted-foreground text-center max-w-sm mb-6">
                You haven't created or joined any projects yet. Get started by creating a new
                workspace.
            </p>
        </div>
    );
}
