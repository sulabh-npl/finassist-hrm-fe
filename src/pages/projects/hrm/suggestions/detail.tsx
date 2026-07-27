import { useEffect, useState } from "react";
import { useParams, useNavigate } from "@/pages/projects/hrm/router";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { suggestionsApi } from "@/utils/hrmApi";
import { useToast } from "@/hooks/use-toast";
import { useHrmAccess } from "@/providers/hrm-access-provider";
import { ArrowLeft, Edit2, Loader2, Gift, Check, X, AlertCircle } from "lucide-react";
import { formatDate } from "@/utils/date";

interface Suggestion {
    id: string;
    title: string;
    description: string;
    status: "DRAFT" | "SUBMITTED" | "READ" | "IMPLEMENTED" | "IGNORED";
    pointsGiven: number;
    pointsGivenBy?: string;
    createdBy: string;
    createdAt: string;
    updatedAt: string;
    creator?: {
        name: string;
        jobTitle: string;
    };
}

// Validation schema for points
const pointsSchema = z.object({
    pointsGiven: z.number().int().positive("Points must be a positive integer"),
});

export default function SuggestionDetailPage() {
    const { orgId, id } = useParams<{ orgId: string; id: string }>();
    const navigate = useNavigate();
    const { toast } = useToast();
    const { isAdmin: isOwner } = useHrmAccess();

    const [suggestion, setSuggestion] = useState<Suggestion | null>(null);
    const [loading, setLoading] = useState(true);
    const [pointsInput, setPointsInput] = useState("");
    const [pointsError, setPointsError] = useState("");
    const [allocatingPoints, setAllocatingPoints] = useState(false);
    const [isAllocateDialogOpen, setIsAllocateDialogOpen] = useState(false);
    const [implementingStatus, setImplementingStatus] = useState(false);
    const [ignoringStatus, setIgnoringStatus] = useState(false);

    useEffect(() => {
        fetchSuggestion();
    }, [orgId, id]);

    const fetchSuggestion = async () => {
        if (!orgId || !id) return;
        try {
            setLoading(true);
            const response = await suggestionsApi.getById(orgId, id);
            if (response.data.success) {
                const suggestion = response.data.data;
                setSuggestion(suggestion);

                // Auto-mark as READ for admins when viewing SUBMITTED suggestions
                if (isOwner && suggestion.status === "SUBMITTED") {
                    try {
                        const updateResponse = await suggestionsApi.update(orgId, id, {
                            status: "READ",
                        });
                        if (updateResponse.data.success) {
                            setSuggestion(updateResponse.data.data);
                        }
                    } catch (error) {
                        // Silently fail if marking as READ fails
                        console.error("Failed to mark as read", error);
                    }
                }
            }
        } catch (error: any) {
            toast({
                title: "Error",
                description: "Failed to fetch suggestion",
                variant: "destructive",
            });
            navigate(`/dash/projects/${orgId}/hrm/suggestions`);
        } finally {
            setLoading(false);
        }
    };

    const handleAllocatePoints = async () => {
        // Validate input
        try {
            const points = parseInt(pointsInput);
            if (isNaN(points)) throw new Error("Invalid input");

            pointsSchema.parse({ pointsGiven: points });
            setPointsError("");
        } catch (error) {
            if (error instanceof z.ZodError) {
                setPointsError(error.issues[0]?.message || "Invalid points value");
            } else {
                setPointsError("Please enter a valid positive number");
            }
            return;
        }

        const points = parseInt(pointsInput);
        if (!orgId || !id) return;

        try {
            setAllocatingPoints(true);
            const response = await suggestionsApi.allocatePoints(orgId, id, points);

            if (response.data.success) {
                toast({
                    title: "Success",
                    description: `${points} points allocated successfully`,
                });
                setSuggestion(response.data.data);
                setPointsInput("");
                setPointsError("");
                setIsAllocateDialogOpen(false);
            }
        } catch (error: any) {
            toast({
                title: "Error",
                description: error.response?.data?.message || "Failed to allocate points",
                variant: "destructive",
            });
        } finally {
            setAllocatingPoints(false);
        }
    };

    const handlePointsInputChange = (value: string) => {
        setPointsInput(value);
        // Clear error when user starts typing
        if (value && pointsError) {
            setPointsError("");
        }
    };

    const handleStatusChange = async (newStatus: "IMPLEMENTED" | "IGNORED") => {
        if (!orgId || !id || !suggestion) return;

        const setStatusLoading =
            newStatus === "IMPLEMENTED" ? setImplementingStatus : setIgnoringStatus;

        try {
            setStatusLoading(true);
            const response = await suggestionsApi.update(orgId, id, {
                status: newStatus,
            });

            if (response.data.success) {
                toast({
                    title: "Success",
                    description: `Suggestion marked as ${newStatus.toLowerCase()}`,
                });
                setSuggestion(response.data.data);
            }
        } catch (error: any) {
            toast({
                title: "Error",
                description:
                    error.response?.data?.message || `Failed to mark as ${newStatus.toLowerCase()}`,
                variant: "destructive",
            });
        } finally {
            setStatusLoading(false);
        }
    };

    const getStatusBadgeColor = (
        status: string,
    ): "default" | "secondary" | "destructive" | "outline" => {
        if (status === "DRAFT") return "secondary";
        if (status === "SUBMITTED") return "outline";
        if (status === "READ") return "outline";
        if (status === "IMPLEMENTED") return "default";
        if (status === "IGNORED") return "destructive";
        return "outline";
    };

    if (loading) {
        return (
            <div className="space-y-6">
                <div className="flex items-center gap-4">
                    <Button variant="outline" size="icon" disabled>
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                    <Skeleton className="h-10 w-48" />
                </div>
                <Card>
                    <CardContent className="pt-6 space-y-4">
                        <Skeleton className="h-6 w-full" />
                        <Skeleton className="h-24 w-full" />
                    </CardContent>
                </Card>
            </div>
        );
    }

    if (!suggestion) {
        return (
            <div className="space-y-6">
                <Button
                    variant="outline"
                    onClick={() => navigate(`/dash/projects/${orgId}/hrm/suggestions`)}
                >
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Back
                </Button>
                <Card>
                    <CardContent className="pt-6 text-center text-muted-foreground">
                        Suggestion not found
                    </CardContent>
                </Card>
            </div>
        );
    }

    const canEdit = suggestion.status === "DRAFT" || suggestion.status === "SUBMITTED";

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Button
                        variant="outline"
                        size="icon"
                        onClick={() => navigate(`/dash/projects/${orgId}/hrm/suggestions`)}
                    >
                        <ArrowLeft className="h-4 w-4" />
                    </Button>
                    <div>
                        <h1 className="text-3xl font-bold">{suggestion.title}</h1>
                        <p className="text-muted-foreground">Suggestion Details</p>
                    </div>
                </div>
                {canEdit && (
                    <Button
                        variant="outline"
                        onClick={() =>
                            navigate(
                                `/dash/projects/${orgId}/hrm/suggestions/create?id=${suggestion.id}`,
                            )
                        }
                    >
                        <Edit2 className="mr-2 h-4 w-4" />
                        Edit
                    </Button>
                )}
            </div>

            {/* Status and Info */}
            <Card>
                <CardHeader>
                    <div className="flex items-center justify-between">
                        <div>
                            <CardTitle>Status</CardTitle>
                            <CardDescription>Current status of this suggestion</CardDescription>
                        </div>
                        <Badge
                            variant={getStatusBadgeColor(suggestion.status)}
                            className="text-lg px-3 py-1"
                        >
                            {suggestion.status}
                        </Badge>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div>
                            <p className="text-sm text-muted-foreground">Created By</p>
                            <p className="font-semibold">
                                {suggestion.creator?.name || suggestion.createdBy}
                            </p>
                            {suggestion.creator?.jobTitle && (
                                <p className="text-xs text-muted-foreground">
                                    {suggestion.creator.jobTitle}
                                </p>
                            )}
                        </div>
                        <div>
                            <p className="text-sm text-muted-foreground">Created</p>
                            <p className="font-semibold">{formatDate(suggestion.createdAt)}</p>
                        </div>
                        <div>
                            <p className="text-sm text-muted-foreground">Updated</p>
                            <p className="font-semibold">{formatDate(suggestion.updatedAt)}</p>
                        </div>
                        <div>
                            <p className="text-sm text-muted-foreground">Points Awarded</p>
                            <p className="font-semibold">
                                {suggestion.pointsGiven > 0 ? `${suggestion.pointsGiven} pts` : "—"}
                            </p>
                        </div>
                        <div>
                            <p className="text-sm text-muted-foreground">Points By</p>
                            <p className="font-semibold">
                                {suggestion.pointsGivenBy
                                    ? suggestion.pointsGivenBy.substring(0, 8)
                                    : "—"}
                            </p>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Description */}
            <Card>
                <CardHeader>
                    <CardTitle>Description</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="prose prose-sm max-w-none dark:prose-invert">
                        <p className="whitespace-pre-wrap text-foreground">
                            {suggestion.description}
                        </p>
                    </div>
                </CardContent>
            </Card>

            {/* Admin Actions */}
            {isOwner && (suggestion.status === "READ" || suggestion.status === "IMPLEMENTED") && (
                <Card className="border-blue-200 bg-blue-50 dark:border-blue-900 dark:bg-blue-950">
                    <CardHeader>
                        <CardTitle className="text-blue-900 dark:text-blue-100">
                            Admin Actions
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <div className="flex gap-2 flex-wrap">
                            <Dialog
                                open={isAllocateDialogOpen}
                                onOpenChange={setIsAllocateDialogOpen}
                            >
                                <DialogTrigger asChild>
                                    <Button className="gap-2">
                                        <Gift className="h-4 w-4" />
                                        Allocate Points
                                    </Button>
                                </DialogTrigger>
                                <DialogContent className="max-h-[90vh] overflow-y-auto">
                                    <DialogHeader>
                                        <DialogTitle>Allocate Story Points</DialogTitle>
                                        <DialogDescription>
                                            Enter the number of story points to award for this
                                            suggestion
                                        </DialogDescription>
                                    </DialogHeader>
                                    <div className="space-y-4">
                                        <div className="space-y-2">
                                            <Input
                                                type="number"
                                                min="1"
                                                placeholder="Enter points..."
                                                value={pointsInput}
                                                onChange={(e) =>
                                                    handlePointsInputChange(e.target.value)
                                                }
                                                disabled={allocatingPoints}
                                                className={
                                                    pointsError
                                                        ? "border-red-500 focus-visible:ring-red-500"
                                                        : ""
                                                }
                                            />
                                            {pointsError && (
                                                <div className="flex items-center gap-2 text-red-600 text-sm">
                                                    <AlertCircle className="h-4 w-4" />
                                                    {pointsError}
                                                </div>
                                            )}
                                        </div>
                                        <div className="flex gap-2">
                                            <Button
                                                onClick={handleAllocatePoints}
                                                disabled={
                                                    allocatingPoints ||
                                                    !pointsInput.trim() ||
                                                    !!pointsError
                                                }
                                                className="flex-1"
                                            >
                                                {allocatingPoints ? (
                                                    <>
                                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                        Allocating...
                                                    </>
                                                ) : (
                                                    "Allocate"
                                                )}
                                            </Button>
                                            <Button
                                                variant="outline"
                                                onClick={() => {
                                                    setIsAllocateDialogOpen(false);
                                                    setPointsInput("");
                                                    setPointsError("");
                                                }}
                                                disabled={allocatingPoints}
                                            >
                                                Cancel
                                            </Button>
                                        </div>
                                    </div>
                                </DialogContent>
                            </Dialog>

                            <Button
                                variant="outline"
                                className="gap-2"
                                onClick={() => handleStatusChange("IMPLEMENTED")}
                                disabled={implementingStatus || ignoringStatus}
                            >
                                {implementingStatus ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Implementing...
                                    </>
                                ) : (
                                    <>
                                        <Check className="h-4 w-4" />
                                        Mark as Implemented
                                    </>
                                )}
                            </Button>

                            <Button
                                variant="destructive"
                                className="gap-2"
                                onClick={() => handleStatusChange("IGNORED")}
                                disabled={implementingStatus || ignoringStatus}
                            >
                                {ignoringStatus ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        Ignoring...
                                    </>
                                ) : (
                                    <>
                                        <X className="h-4 w-4" />
                                        Mark as Ignored
                                    </>
                                )}
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            )}
        </div>
    );
}
