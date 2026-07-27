"use client";

import axios from "axios";
import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useRef,
    useState,
    type ReactNode,
} from "react";
import { useParams } from "react-router-dom";

import type { Project, ProjectAccess } from "../types/project";
import { getMyAccessLevelAPI, GetProjectByIdAPI } from "../pages/projects/api";

export type ProjectStatus = "loading" | "ready" | "error" | "404" | "403";

interface ProjectContextType {
    project: Project | null;
    access: ProjectAccess | null;
    refreshProject: () => Promise<void>;
    projectId: string | null;
    status: ProjectStatus;

    isFullScreen: boolean;
    setIsFullScreen: (value: boolean) => void;

    dateFormat: "AD" | "BS";
    setDateFormat: (format: "AD" | "BS") => void;
}

const ProjectContext = createContext<ProjectContextType | undefined>(undefined);

export function ProjectProvider({ children }: { children: ReactNode }) {
    const params = useParams<{ projectId: string }>();

    // const projectId = params.projectId ?? null;
    const projectId = useMemo(() => params.projectId ?? null, [params.projectId]);

    const [project, setProject] = useState<Project | null>(null);
    const [access, setAccess] = useState<ProjectAccess | null>(null);
    const [status, setStatus] = useState<ProjectStatus>("loading");
    const [isFullScreen, setIsFullScreen] = useState<boolean>(false);

    // Sync React isFullScreen state with native browser fullscreen changes
    useEffect(() => {
        const handleFullscreenChange = () => {
            const isNativeFull = !!document.fullscreenElement;
            setIsFullScreen(isNativeFull);
        };

        document.addEventListener("fullscreenchange", handleFullscreenChange);
        return () => {
            document.removeEventListener("fullscreenchange", handleFullscreenChange);
        };
    }, []);

    // Side effect to trigger native browser fullscreen mode
    useEffect(() => {
        const isNativeFull = !!document.fullscreenElement;
        if (isFullScreen && !isNativeFull) {
            document.documentElement.requestFullscreen().catch((err) => {
                console.error("Error attempting to enable fullscreen mode:", err);
            });
        } else if (!isFullScreen && isNativeFull) {
            document.exitFullscreen().catch((err) => {
                console.error("Error attempting to exit fullscreen mode:", err);
            });
        }
    }, [isFullScreen]);

    // Keyboard shortcut to toggle fullscreen (Alt + F)
    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.altKey && event.key.toLowerCase() === "f") {
                event.preventDefault();
                setIsFullScreen((prev) => !prev);
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => {
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, []);

    const fetchIdRef = useRef(0);
    const projectIdRef = useRef<string | null>(projectId);

    useEffect(() => {
        projectIdRef.current = projectId;
    }, [projectId]);

    const [dateFormat, setDateFormat] = useState<"AD" | "BS">(() => {
        const stored = localStorage.getItem("dateFormat");

        return stored === "AD" || stored === "BS" ? stored : "AD";
    });

    useEffect(() => {
        localStorage.setItem("dateFormat", dateFormat);
    }, [dateFormat]);

    const refreshProject = useCallback(async () => {
        const currentProjectId = projectIdRef.current;

        if (!currentProjectId) {
            setProject(null);
            setAccess(null);
            setStatus("error");
            return;
        }

        const fetchId = ++fetchIdRef.current;

        try {
            setStatus((prev) => (prev === "loading" ? prev : "loading"));

            const [projectData, accessData] = await Promise.all([
                GetProjectByIdAPI(currentProjectId),
                getMyAccessLevelAPI(currentProjectId),
            ]);

            if (fetchId !== fetchIdRef.current) return;

            setProject((prev) => (prev?.id === projectData.id ? prev : projectData));

            setAccess((prev) =>
                JSON.stringify(prev) === JSON.stringify(accessData) ? prev : accessData,
            );

            document.title = `${projectData.name} - Fin-Assist`;

            setStatus("ready");
        } catch (error) {
            if (fetchId !== fetchIdRef.current) return;

            setProject(null);
            setAccess(null);

            if (axios.isAxiosError(error)) {
                const statusCode = error.response?.status;

                if (statusCode === 404) {
                    setStatus("404");
                } else if (statusCode === 403) {
                    setStatus("403");
                } else {
                    setStatus("error");
                }
            } else {
                setStatus("error");
            }
        }
    }, []);

    useEffect(() => {
        void refreshProject();
    }, [projectId]);

    const contextValue = useMemo<ProjectContextType>(
        () => ({
            project,
            access,
            refreshProject,
            projectId,
            status,
            dateFormat,
            setDateFormat,
            isFullScreen,
            setIsFullScreen,
        }),
        [project, access, projectId, status, dateFormat, refreshProject, isFullScreen, setIsFullScreen],
    );

    return <ProjectContext.Provider value={contextValue}>{children}</ProjectContext.Provider>;
}

export function useProject() {
    const context = useContext(ProjectContext);

    if (!context) {
        throw new Error("useProject must be used within ProjectProvider");
    }

    return context;
}
