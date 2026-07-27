import { useEffect, useState } from "react";
import { useParams, useNavigate, useSearchParams } from "@/pages/projects/hrm/router";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { suggestionsApi } from "@/utils/hrmApi";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, Loader2, AlertCircle } from "lucide-react";

interface Suggestion {
  id: string;
  title: string;
  description: string;
  status: string;
}

// Validation Schema - matching backend
const suggestionSchema = z.object({
  title: z
    .string()
    .min(3, "Title must be at least 3 characters")
    .max(200, "Title must not exceed 200 characters"),
  description: z
    .string()
    .min(10, "Description must be at least 10 characters")
    .max(2000, "Description must not exceed 2000 characters"),
});

type ValidationErrors = {
  title?: string;
  description?: string;
};

export default function CreateSuggestionPage() {
  const { orgId } = useParams<{ orgId: string }>();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();

  const suggestionId = searchParams.get("id");
  const [isLoading, setIsLoading] = useState(!!suggestionId);
  const [isDraftSubmitting, setIsDraftSubmitting] = useState(false);
  const [isReviewSubmitting, setIsReviewSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    title: "",
    description: "",
  });

  const [errors, setErrors] = useState<ValidationErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [suggestion, setSuggestion] = useState<Suggestion | null>(null);

  useEffect(() => {
    if (suggestionId && orgId) {
      fetchSuggestion();
    }
  }, [suggestionId, orgId]);

  const fetchSuggestion = async () => {
    if (!orgId || !suggestionId) return;
    try {
      setIsLoading(true);
      const response = await suggestionsApi.getById(orgId, suggestionId);
      if (response.data.success) {
        const data = response.data.data;
        setSuggestion(data);
        setFormData({
          title: data.title,
          description: data.description,
        });

        // Check if user can edit
        if (data.status !== "DRAFT" && data.status !== "SUBMITTED") {
          toast({
            title: "Cannot Edit",
            description:
              "This suggestion has already been reviewed and cannot be edited",
            variant: "destructive",
          });
          navigate(`/dash/projects/${orgId}/hrm/suggestions/${suggestionId}`);
        }
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to fetch suggestion",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Validate field on change
  const validateField = (fieldName: string, value: string) => {
    try {
      suggestionSchema
        .pick({ [fieldName]: true } as any)
        .parse({ [fieldName]: value });
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[fieldName as keyof ValidationErrors];
        return newErrors;
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        setErrors((prev) => ({
          ...prev,
          [fieldName]: error.issues[0]?.message || "Invalid input",
        }));
      }
    }
  };

  const handleInputChange = (fieldName: string, value: string) => {
    setFormData((prev) => ({ ...prev, [fieldName]: value }));
    if (touched[fieldName]) {
      validateField(fieldName, value);
    }
  };

  const handleBlur = (fieldName: string) => {
    setTouched((prev) => ({ ...prev, [fieldName]: true }));
    validateField(fieldName, formData[fieldName as keyof typeof formData]);
  };

  const validateForm = (): boolean => {
    try {
      suggestionSchema.parse(formData);
      setErrors({});
      return true;
    } catch (error) {
      if (error instanceof z.ZodError) {
        const newErrors: ValidationErrors = {};
        error.issues.forEach((err) => {
          const field = err.path[0] as string;
          newErrors[field as keyof ValidationErrors] = err.message;
        });
        setErrors(newErrors);
      }
      return false;
    }
  };

  const handleSubmit = async (status: "DRAFT" | "SUBMITTED") => {
    // Mark all fields as touched
    setTouched({ title: true, description: true });

    // Validate form
    if (!validateForm()) {
      toast({
        title: "Validation Error",
        description: "Please fix the errors below",
        variant: "destructive",
      });
      return;
    }

    if (!orgId) return;

    const isSubmitForReview = status === "SUBMITTED";
    const setSubmitting = isSubmitForReview
      ? setIsReviewSubmitting
      : setIsDraftSubmitting;

    try {
      setSubmitting(true);

      let response;
      if (suggestion) {
        // Update existing suggestion
        response = await suggestionsApi.update(orgId, suggestion.id, {
          title: formData.title,
          description: formData.description,
          status,
        });
      } else {
        // Create new suggestion
        response = await suggestionsApi.create(orgId, {
          title: formData.title,
          description: formData.description,
        });
      }

      if (response.data.success) {
        const successMessage = suggestion
          ? status === "SUBMITTED"
            ? "Suggestion submitted successfully"
            : "Suggestion saved as draft"
          : status === "SUBMITTED"
            ? "Suggestion created and submitted successfully"
            : "Suggestion created as draft";

        toast({
          title: "Success",
          description: successMessage,
        });

        navigate(`/dash/projects/${orgId}/hrm/suggestions`);
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description:
          error.response?.data?.message || "Failed to save suggestion",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const isFormValid =
    Object.keys(errors).length === 0 &&
    formData.title.trim() &&
    formData.description.trim();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button
          variant="outline"
          size="icon"
          onClick={() => navigate(`/dash/projects/${orgId}/hrm/suggestions`)}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold">
            {suggestion ? "Edit Suggestion" : "Create Suggestion"}
          </h1>
          <p className="text-muted-foreground">
            {suggestion
              ? "Update your suggestion details"
              : "Share your improvement idea"}
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Suggestion Details</CardTitle>
          <CardDescription>
            Provide a clear title and detailed description of your suggestion
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="title">Title *</Label>
            <Input
              id="title"
              placeholder="Brief title of your suggestion"
              value={formData.title}
              onChange={(e) => handleInputChange("title", e.target.value)}
              onBlur={() => handleBlur("title")}
              maxLength={200}
              disabled={isDraftSubmitting || isReviewSubmitting}
              className={
                errors.title && touched.title
                  ? "border-red-500 focus:border-red-500"
                  : ""
              }
            />
            {errors.title && touched.title && (
              <div className="flex items-center gap-2 text-red-500 text-sm">
                <AlertCircle className="h-4 w-4" />
                {errors.title}
              </div>
            )}
            <p className="text-xs text-muted-foreground">
              {formData.title.length}/200 characters
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description *</Label>
            <Textarea
              id="description"
              placeholder="Detailed description of your suggestion (what, why, how)"
              value={formData.description}
              onChange={(e) => handleInputChange("description", e.target.value)}
              onBlur={() => handleBlur("description")}
              maxLength={2000}
              rows={8}
              disabled={isDraftSubmitting || isReviewSubmitting}
              className={
                errors.description && touched.description
                  ? "border-red-500 focus:border-red-500"
                  : ""
              }
            />
            {errors.description && touched.description && (
              <div className="flex items-center gap-2 text-red-500 text-sm">
                <AlertCircle className="h-4 w-4" />
                {errors.description}
              </div>
            )}
            <p className="text-xs text-muted-foreground">
              {formData.description.length}/2000 characters
            </p>
          </div>

          <div className="space-y-4 pt-4 border-t">
            <p className="text-sm text-muted-foreground">
              💡 Tip: Save as draft to keep working on it, or submit for review
              by admins
            </p>

            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => handleSubmit("DRAFT")}
                disabled={
                  isDraftSubmitting ||
                  isReviewSubmitting ||
                  !formData.title.trim() ||
                  !formData.description.trim()
                }
              >
                {isDraftSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Save as Draft"
                )}
              </Button>
              <Button
                onClick={() => handleSubmit("SUBMITTED")}
                disabled={
                  isDraftSubmitting || isReviewSubmitting || !isFormValid
                }
              >
                {isReviewSubmitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  "Submit for Review"
                )}
              </Button>
              <Button
                variant="ghost"
                onClick={() => navigate(`/dash/projects/${orgId}/hrm/suggestions`)}
                disabled={isDraftSubmitting || isReviewSubmitting}
              >
                Cancel
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}


