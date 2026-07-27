import { useEffect, useState } from "react";
import {
    Inbox,
    Loader2,
    CheckCircle2,
    XCircle,
    CalendarDays,
    Building2,
    UserRound,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatDate } from "@/utils/date";
import { GetUserInvitesAPI, RespondToInviteAPI } from "@/pages/auth/api";
import { toast } from "sonner";
import type { ProjectInvite } from "@/types/project";

export default function InvitesPage() {
    const [invites, setInvites] = useState<ProjectInvite[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [actionId, setActionId] = useState<string | null>(null);

    useEffect(() => {
        const loadInvites = async () => {
            setLoading(true);
            setError(null);

            try {
                const data = await GetUserInvitesAPI();
                setInvites(data);
            } catch {
                setInvites([]);
                setError("Failed to load invites.");
            } finally {
                setLoading(false);
            }
        };

        void loadInvites();
    }, []);

    const handleInviteAction = async (inviteId: string, action: "accept" | "decline") => {
        setActionId(inviteId);

        try {
            await RespondToInviteAPI(inviteId, action);
            setInvites((currentInvites) =>
                currentInvites.filter((invite) => invite.id !== inviteId),
            );
            toast.success(action === "accept" ? "Invite accepted." : "Invite declined.");
        } catch {
            toast.error("Failed to update invite.");
        } finally {
            setActionId(null);
        }
    };

    const pendingCount = invites.length;

    return (
        <section className="space-y-4">
            <header className="flex flex-col gap-3 border-b border-slate-200 pb-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                        Collaboration
                    </p>
                    <h1 className="mt-1 text-xl font-semibold text-slate-900">Invites</h1>
                    <p className="mt-1 text-sm text-slate-600">
                        Manage project invitations and pending access requests.
                    </p>
                </div>
                <Badge variant="secondary" className="h-8 px-3 text-xs">
                    {pendingCount} pending
                </Badge>
            </header>

            {error ? (
                <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                    {error}
                </p>
            ) : null}

            {loading ? (
                <div className="flex items-center justify-center rounded-xl border border-slate-200 bg-white p-8 text-slate-500">
                    <span className="inline-flex items-center gap-2 text-sm">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Loading invites...
                    </span>
                </div>
            ) : null}

            {!loading && invites.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center">
                    <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-slate-100">
                        <Inbox className="h-5 w-5 text-slate-500" />
                    </div>
                    <h2 className="mt-4 text-lg font-semibold text-slate-900">No invites yet</h2>
                    <p className="mt-1 text-sm text-slate-600">
                        Incoming project invitations will appear here.
                    </p>
                </div>
            ) : null}

            {!loading && invites.length > 0 ? (
                <div className="grid gap-4">
                    {invites.map((invite) => (
                        <Card key={invite.id} className="border-slate-200 shadow-sm">
                            <CardContent className="p-4 sm:p-5">
                                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                                    <div className="space-y-3">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <Badge variant="outline">{invite.status}</Badge>
                                            <span className="text-sm font-medium text-slate-900">
                                                {invite.project?.name || "Project invite"}
                                            </span>
                                        </div>

                                        <div className="grid gap-2 text-sm text-slate-600 sm:grid-cols-2">
                                            <div className="flex items-center gap-2">
                                                <Building2 className="h-4 w-4 text-slate-400" />
                                                <span>
                                                    {invite.project?.description ||
                                                        invite.projectId}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <UserRound className="h-4 w-4 text-slate-400" />
                                                <span>
                                                    {invite.invitedBy?.name ||
                                                        invite.invitedBy?.email ||
                                                        "Workspace admin"}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <CalendarDays className="h-4 w-4 text-slate-400" />
                                                <span>{formatDate(invite.createdAt)}</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex flex-row items-center gap-2 w-full sm:w-auto mt-2 sm:mt-0 justify-stretch sm:justify-start">
                                        <Button
                                            variant="outline"
                                            onClick={() =>
                                                void handleInviteAction(invite.id, "decline")
                                            }
                                            disabled={actionId === invite.id}
                                            className="flex-1 sm:flex-none justify-center h-9 text-sm"
                                        >
                                            <XCircle className="h-4 w-4 mr-1.5 shrink-0" />
                                            Decline
                                        </Button>
                                        <Button
                                            onClick={() =>
                                                void handleInviteAction(invite.id, "accept")
                                            }
                                            disabled={actionId === invite.id}
                                            className="flex-1 sm:flex-none justify-center h-9 text-sm bg-[#0f766e] hover:bg-[#0d5f58] text-white"
                                        >
                                            <CheckCircle2 className="h-4 w-4 mr-1.5 shrink-0" />
                                            Accept
                                        </Button>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            ) : null}
        </section>
    );
}
