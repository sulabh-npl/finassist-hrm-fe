import { useEffect, useState } from "react";
import { useParams, useNavigate } from "@/pages/projects/hrm/router";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { suggestionsApi } from "@/utils/hrmApi";
import { useToast } from "@/hooks/use-toast";
import { useHrmAccess } from "@/providers/hrm-access-provider";
import { ArrowLeft, Plus, Eye } from "lucide-react";
import { formatDate } from "@/utils/date";

interface Suggestion {
  id: string;
  title: string;
  description: string;
  status: "DRAFT" | "SUBMITTED" | "READ" | "IMPLEMENTED" | "IGNORED";
  pointsGiven: number;
  createdBy: string;
  createdAt: string;
  creator?: {
    name: string;
    jobTitle: string;
  };
}

export default function SuggestionsListPage() {
  const { orgId } = useParams<{ orgId: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { isAdmin: isOwner } = useHrmAccess();

  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(true);

  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    pages: 0,
  });

  const [filter, setFilter] = useState<string>("DRAFT");

  useEffect(() => {
    fetchSuggestions();
  }, [orgId, pagination.page, filter]);

  const fetchSuggestions = async () => {
    if (!orgId) return;
    try {
      setLoading(true);
      const filters: any = {
        status: filter !== "ALL" ? filter : undefined,
      };

      // Admin can filter by specific user, but backend automatically filters
      // non-admin users to show only their own suggestions
      if (isOwner && filter === "ALL") {
        // For admins viewing all, we could add a filter but it's already handled by backend
      }

      const response = await suggestionsApi.list(
        orgId,
        pagination.page,
        pagination.limit,
        filters,
      );

      if (response.data.success) {
        setSuggestions(response.data.data || []);
        if (response.data.pagination) {
          setPagination(response.data.pagination);
        }
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to fetch suggestions",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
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

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            size="icon"
            onClick={() => navigate(`/dash/projects/${orgId}/hrm/dashboard`)}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Suggestions</h1>
            <p className="text-muted-foreground">
              {isOwner
                ? "Manage all improvement suggestions"
                : "Create and track your improvement suggestions"}
            </p>
          </div>
        </div>
        {!isOwner && (
          <Button
            onClick={() => navigate(`/dash/projects/${orgId}/hrm/suggestions/create`)}
            className="gap-2"
          >
            <Plus className="h-4 w-4" />
            New Suggestion
          </Button>
        )}
      </div>

      {/* Filter Tabs */}
      <Card>
        <CardHeader>
          <CardTitle>Filter by Status</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs value={filter} onValueChange={setFilter}>
            <TabsList className="grid w-full grid-cols-5">
              <TabsTrigger value="DRAFT">Draft</TabsTrigger>
              <TabsTrigger value="SUBMITTED">Submitted</TabsTrigger>
              <TabsTrigger value="READ">Read</TabsTrigger>
              <TabsTrigger value="IMPLEMENTED">Implemented</TabsTrigger>
              <TabsTrigger value="IGNORED">Ignored</TabsTrigger>
            </TabsList>
          </Tabs>
        </CardContent>
      </Card>

      {/* Suggestions List */}
      <Card>
        <CardHeader>
          <CardTitle>
            {isOwner ? "All Suggestions" : "My Suggestions"}
          </CardTitle>
          <CardDescription>
            Page {pagination.page} of {pagination.pages} ({pagination.total}{" "}
            total)
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, idx) => (
                <Skeleton key={idx} className="h-16" />
              ))}
            </div>
          ) : suggestions.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No suggestions found
            </div>
          ) : (
            <div className="rounded-md border overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Title</TableHead>
                    {isOwner && <TableHead>Created By</TableHead>}
                    <TableHead>Status</TableHead>
                    <TableHead>Points</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {suggestions.map((suggestion) => (
                    <TableRow key={suggestion.id}>
                      <TableCell className="font-medium">
                        <div className="line-clamp-1">{suggestion.title}</div>
                      </TableCell>
                      {isOwner && (
                        <TableCell className="text-sm text-muted-foreground">
                          {suggestion.createdBy}
                        </TableCell>
                      )}
                      <TableCell>
                        <Badge variant={getStatusBadgeColor(suggestion.status)}>
                          {suggestion.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {suggestion.pointsGiven > 0 ? (
                          <span className="font-semibold">
                            {suggestion.pointsGiven} pts
                          </span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell>{formatDate(suggestion.createdAt)}</TableCell>
                      <TableCell className="text-right">
                        <div className="flex gap-2 justify-end">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              navigate(
                                `/dash/projects/${orgId}/hrm/suggestions/${suggestion.id}`,
                              )
                            }
                          >
                            <Eye className="h-4 w-4 mr-1" />
                            View
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          {pagination.pages > 1 && (
            <div className="flex items-center justify-between mt-4">
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  setPagination((p) => ({
                    ...p,
                    page: Math.max(1, p.page - 1),
                  }))
                }
                disabled={pagination.page === 1}
              >
                Previous
              </Button>
              <span className="text-sm text-muted-foreground">
                Page {pagination.page} of {pagination.pages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  setPagination((p) => ({
                    ...p,
                    page: Math.min(p.pages, p.page + 1),
                  }))
                }
                disabled={pagination.page === pagination.pages}
              >
                Next
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}


