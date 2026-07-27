"use client";

import { useState, useRef } from "react";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";
import { useAuth } from "@/providers/auth-provider";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
    CardFooter,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import {
    User,
    Phone,
    MapPin,
    Camera,
    Loader2,
    Building2,
    Lock,
    Mail,
    History,
    ShieldCheck,
    LogOut,
} from "lucide-react";
import { apiClient } from "@/utils/api";
import { formatDate } from "@/utils/date";
import { toast } from "sonner";
import { uploadFile } from "@/utils/file";
// --- Types ---
interface EditProfileFormData {
    name: string;
    phone?: string;
    bio?: string;
    address?: string;
}

interface ChangePasswordFormData {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
}

export default function ProfilePage() {
    const { user, refreshUser } = useAuth();
    const [isUploading, setIsUploading] = useState(false);
    const [isSubmittingProfile, setIsSubmittingProfile] = useState(false);
    const [isSubmittingPassword, setIsSubmittingPassword] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Profile Form
    const {
        register: registerProfile,
        handleSubmit: handleSubmitProfile,
        formState: { errors: profileErrors, isDirty: isProfileDirty },
    } = useForm<EditProfileFormData>({
        values: {
            name: user?.name || "",
            phone: user?.phone || "",
            bio: user?.bio || "",
            address: user?.address || "",
        },
    });

    // Password Form
    const {
        register: registerPassword,
        handleSubmit: handleSubmitPassword,
        reset: resetPassword,
        formState: { errors: passwordErrors },
    } = useForm<ChangePasswordFormData>();

    if (!user) {
        return (
            <div className="flex items-center justify-center min-h-[60vh]">
                <div className="flex flex-col items-center gap-4">
                    <Loader2 className="h-8 w-8 animate-spin text-[#0f766e]" />
                    <p className="text-sm text-muted-foreground font-medium">
                        Loading profile data...
                    </p>
                </div>
            </div>
        );
    }

    // --- Handlers ---

    const handleAvatarClick = () => fileInputRef.current?.click();

    const handleAvatarUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        if (file.size > 5 * 1024 * 1024) {
            toast("File size exceeds 5MB limit.");
            return;
        }

        setIsUploading(true);
        try {
            // const formData = new FormData();
            // formData.append("file", file);
            // const uploadResponse = await apiClient.post("/upload/public", formData, {
            //     headers: { "Content-Type": "multipart/form-data" },
            // });
            const uploadResponse = await uploadFile(file);

            await apiClient.patch(`/auth/profile`, {
                ...user,
                avatar: uploadResponse.url,
            });
            await refreshUser();
            // toast({ title: "Success", description: "Profile picture updated." });
            toast.success("Profile picture updated.");
        } catch {
            toast.error("Could not upload image.");
        } finally {
            setIsUploading(false);
        }
    };

    const onProfileSubmit = async (data: EditProfileFormData) => {
        setIsSubmittingProfile(true);
        try {
            await apiClient.patch(`/auth/profile`, data);
            await refreshUser();
            toast.success("Profile updated.");
        } catch {
            toast.error("Failed to update profile.");
        } finally {
            setIsSubmittingProfile(false);
        }
    };

    const onPasswordSubmit = async (data: ChangePasswordFormData) => {
        if (data.newPassword !== data.confirmPassword) {
            // toast({
            //     title: "Error",
            //     description: "New passwords do not match.",
            //     variant: "destructive",
            // });
            toast.error("New passwords do not match.");
            return;
        }

        setIsSubmittingPassword(true);
        try {
            await apiClient.post(`/auth/change-password`, {
                currentPassword: data.currentPassword,
                newPassword: data.newPassword,
            });
            resetPassword();
            toast.success("Password updated.");
        } catch {
            toast.error("Failed to change password.");
        } finally {
            setIsSubmittingPassword(false);
        }
    };

    const getInitials = (name?: string) => {
        return name
            ? name
                  .split(" ")
                  .map((n) => n[0])
                  .slice(0, 2)
                  .join("")
                  .toUpperCase()
            : "U";
    };

    return (
        <div className="container max-w-7xl mx-auto px-4 py-6 sm:px-6 sm:py-10 space-y-6 sm:space-y-8">
            {/* Page Header */}
            <div className="flex flex-col gap-1.5 sm:gap-2 border-b border-gray-100 pb-4 sm:pb-6">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1f2a44]">
                    Account Settings
                </h1>
                <p className="text-[#3d465d] text-sm sm:text-base leading-relaxed">
                    Manage your personal details, workspace preferences, and security settings.
                </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8">
                {/* Left Sidebar: ID Card & Quick Stats */}
                <div className="lg:col-span-4 space-y-4 sm:space-y-6">
                    <Card className="overflow-hidden shadow-lg border-0 ring-1 ring-black/5">
                        <div className="h-24 sm:h-32 bg-gradient-to-r from-[#1f2a44] to-[#0f766e] relative">
                            {/* Abstract decorative element */}
                            <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAiIGhlaWdodD0iMjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMSIgY3k9IjEiIHI9IjEiIGZpbGw9InJnYmEoMjU1LDI1NSwyNTUsMC4xKSIvPjwvc3ZnPg==')] opacity-20" />
                        </div>
                        <CardContent className="pt-0 relative px-4 sm:px-6">
                            <div className="flex justify-between items-end -mt-10 sm:-mt-12 mb-3 sm:mb-4">
                                <div className="relative group">
                                    <div className="absolute -inset-0.5 rounded-full bg-gradient-to-r from-[#0f766e] to-[#1f2a44] opacity-75 blur group-hover:opacity-100 transition duration-200"></div>
                                    <Avatar className="h-20 w-20 sm:h-24 sm:w-24 border-3 sm:border-4 border-white shadow-xl relative">
                                        <AvatarImage
                                            src={user.avatar || undefined}
                                            className="object-cover"
                                        />
                                        <AvatarFallback className="text-xl sm:text-2xl font-bold bg-[#f7f1e7] text-[#1f2a44]">
                                            {getInitials(user.name)}
                                        </AvatarFallback>
                                    </Avatar>
                                    <button
                                        onClick={handleAvatarClick}
                                        disabled={isUploading}
                                        className="absolute bottom-0 right-0 p-1.5 sm:p-2 bg-[#0f766e] text-white rounded-full shadow-lg hover:bg-[#0d5f58] transition-all cursor-pointer disabled:opacity-50 ring-2 ring-white"
                                        title="Change Avatar"
                                    >
                                        {isUploading ? (
                                            <Loader2 className="h-3.5 w-3.5 sm:h-4 sm:w-4 animate-spin" />
                                        ) : (
                                            <Camera className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                                        )}
                                    </button>
                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        className="hidden"
                                        accept="image/*"
                                        onChange={handleAvatarUpload}
                                    />
                                </div>
                            </div>

                            <div className="space-y-1 mb-4 sm:mb-6">
                                <h3 className="font-bold text-xl sm:text-2xl text-[#1f2a44] truncate">
                                    {user.name}
                                </h3>
                                <div className="flex items-center text-xs sm:text-sm text-[#3d465d] gap-1.5 sm:gap-2 min-w-0">
                                    <Mail className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-[#0f766e] shrink-0" />
                                    <span className="truncate">{user.email}</span>
                                </div>
                            </div>

                            <Separator className="my-4 bg-gray-100" />

                            <div className="space-y-4">
                                <div className="flex items-center justify-between text-sm group hover:bg-gray-50 p-2 rounded-lg transition-colors -mx-2">
                                    <span className="flex items-center gap-2 text-[#3d465d]">
                                        <Building2 className="h-4 w-4 text-[#0f766e]" />{" "}
                                        Organizations
                                    </span>
                                </div>

                                <div className="flex items-center justify-between text-sm group hover:bg-gray-50 p-2 rounded-lg transition-colors -mx-2">
                                    <span className="flex items-center gap-2 text-[#3d465d]">
                                        <History className="h-4 w-4 text-[#0f766e]" /> Member Since
                                    </span>
                                    <span className="font-medium text-[#1f2a44]">
                                        {formatDate(user.createdAt)}
                                    </span>
                                </div>
                            </div>

                            <Separator className="my-4 bg-gray-100" />

                            <Link
                                to="/auth/logout"
                                className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-red-500 transition-all duration-200 hover:bg-red-50 hover:text-red-600 group/logout -mx-2"
                            >
                                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 transition-colors duration-200 group-hover/logout:bg-red-100">
                                    <LogOut className="h-4 w-4 transition-colors duration-200 group-hover/logout:text-red-500" />
                                </div>
                                <span className="text-sm font-medium">Log out</span>
                            </Link>
                        </CardContent>
                    </Card>
                </div>

                {/* Right Content: Tabs */}
                <div className="lg:col-span-8">
                    <Tabs defaultValue="general" className="w-full">
                        <TabsList className="grid w-full grid-cols-2 mb-6 sm:mb-8 h-auto bg-transparent gap-2 p-0">
                            <TabsTrigger
                                value="general"
                                className="data-[state=active]:bg-[#1f2a44] data-[state=active]:text-white data-[state=active]:shadow-md text-xs sm:text-sm font-semibold h-10 sm:h-12 rounded-lg sm:rounded-xl border border-transparent data-[state=inactive]:bg-white data-[state=inactive]:border-gray-200 data-[state=inactive]:text-[#3d465d] transition-all"
                            >
                                <User className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-1.5 sm:mr-2" />
                                <span className="hidden sm:inline">General Information</span>
                                <span className="sm:hidden">General</span>
                            </TabsTrigger>
                            <TabsTrigger
                                value="security"
                                className="data-[state=active]:bg-[#1f2a44] data-[state=active]:text-white data-[state=active]:shadow-md text-xs sm:text-sm font-semibold h-10 sm:h-12 rounded-lg sm:rounded-xl border border-transparent data-[state=inactive]:bg-white data-[state=inactive]:border-gray-200 data-[state=inactive]:text-[#3d465d] transition-all"
                            >
                                <Lock className="h-3.5 w-3.5 sm:h-4 sm:w-4 mr-1.5 sm:mr-2" />
                                <span className="hidden sm:inline">Security & Password</span>
                                <span className="sm:hidden">Security</span>
                            </TabsTrigger>
                        </TabsList>

                        {/* General Tab */}
                        <TabsContent value="general" className="mt-0">
                            <Card className="border-0 shadow-sm ring-1 ring-black/5">
                                <CardHeader className="pb-3 sm:pb-4 px-4 sm:px-6 pt-4 sm:pt-6">
                                    <CardTitle className="text-lg sm:text-xl text-[#1f2a44]">
                                        Profile Details
                                    </CardTitle>
                                    <CardDescription className="text-xs sm:text-sm leading-relaxed">
                                        Update your public profile and contact information visible
                                        to your organization.
                                    </CardDescription>
                                </CardHeader>
                                <form onSubmit={handleSubmitProfile(onProfileSubmit)}>
                                    <CardContent className="space-y-4 sm:space-y-6 px-4 sm:px-6">
                                        <div className="grid gap-6 md:grid-cols-2">
                                            <div className="space-y-2">
                                                <Label htmlFor="name" className="text-[#1f2a44]">
                                                    Full Name
                                                </Label>
                                                <div className="relative">
                                                    <User className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                                                    <Input
                                                        id="name"
                                                        className="pl-9 border-gray-200 focus:border-[#0f766e] focus:ring-[#0f766e]"
                                                        {...registerProfile("name", {
                                                            required: "Name is required",
                                                        })}
                                                    />
                                                </div>
                                                {profileErrors.name && (
                                                    <p className="text-xs text-red-500">
                                                        {profileErrors.name.message}
                                                    </p>
                                                )}
                                            </div>

                                            <div className="space-y-2">
                                                <Label htmlFor="phone" className="text-[#1f2a44]">
                                                    Phone Number
                                                </Label>
                                                <div className="relative">
                                                    <Phone className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                                                    <Input
                                                        id="phone"
                                                        className="pl-9 border-gray-200 focus:border-[#0f766e] focus:ring-[#0f766e]"
                                                        placeholder="+977 9800000000"
                                                        {...registerProfile("phone")}
                                                    />
                                                </div>
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <Label htmlFor="address" className="text-[#1f2a44]">
                                                Address
                                            </Label>
                                            <div className="relative">
                                                <MapPin className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                                                <Input
                                                    id="address"
                                                    className="pl-9 border-gray-200 focus:border-[#0f766e] focus:ring-[#0f766e]"
                                                    placeholder="Kathmandu, Nepal"
                                                    {...registerProfile("address")}
                                                />
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <Label htmlFor="bio" className="text-[#1f2a44]">
                                                Bio
                                            </Label>
                                            <Textarea
                                                id="bio"
                                                placeholder="Tell us a little about your role..."
                                                className="min-h-[120px] resize-none border-gray-200 focus:border-[#0f766e] focus:ring-[#0f766e]"
                                                {...registerProfile("bio")}
                                            />
                                            <p className="text-[11px] text-[#3d465d] text-right">
                                                A brief description for your public profile card.
                                            </p>
                                        </div>
                                    </CardContent>
                                    <CardFooter className="bg-[#f7f1e7]/30 px-4 sm:px-6 py-3 sm:py-4 flex justify-end rounded-b-xl">
                                        <Button
                                            type="submit"
                                            disabled={isSubmittingProfile || !isProfileDirty}
                                            className="bg-[#1f2a44] hover:bg-[#0f766e] text-white transition-colors h-9 sm:h-10 text-sm"
                                        >
                                            {isSubmittingProfile && (
                                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                            )}
                                            {isSubmittingProfile ? "Saving..." : "Save Changes"}
                                        </Button>
                                    </CardFooter>
                                </form>
                            </Card>
                        </TabsContent>

                        {/* Security Tab */}
                        <TabsContent value="security" className="mt-0">
                            <Card className="border-0 shadow-sm ring-1 ring-black/5">
                                <CardHeader className="pb-3 sm:pb-4 px-4 sm:px-6 pt-4 sm:pt-6">
                                    <CardTitle className="text-lg sm:text-xl text-[#1f2a44]">
                                        Security
                                    </CardTitle>
                                    <CardDescription className="text-xs sm:text-sm leading-relaxed">
                                        Manage your password and account security settings.
                                    </CardDescription>
                                </CardHeader>
                                <form onSubmit={handleSubmitPassword(onPasswordSubmit)}>
                                    <CardContent className="space-y-4 sm:space-y-6 px-4 sm:px-6">
                                        <div className="rounded-lg bg-[#f7f1e7]/50 p-4 border border-[#f59e0b]/20">
                                            <div className="flex gap-3">
                                                <ShieldCheck className="h-5 w-5 text-[#f59e0b] mt-0.5" />
                                                <div className="space-y-1">
                                                    <h4 className="text-sm font-semibold text-[#1f2a44]">
                                                        Password Requirements
                                                    </h4>
                                                    <p className="text-xs text-[#3d465d]">
                                                        Ensure your account is secure by using a
                                                        strong password. We recommend at least 8
                                                        characters, mixing letters, numbers, and
                                                        symbols.
                                                    </p>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <Label
                                                htmlFor="currentPassword"
                                                className="text-[#1f2a44]"
                                            >
                                                Current Password
                                            </Label>
                                            <Input
                                                id="currentPassword"
                                                type="password"
                                                className="border-gray-200 focus:border-[#0f766e] focus:ring-[#0f766e]"
                                                {...registerPassword("currentPassword", {
                                                    required: "Current password is required",
                                                })}
                                            />
                                            {passwordErrors.currentPassword && (
                                                <p className="text-xs text-red-500">
                                                    {passwordErrors.currentPassword.message}
                                                </p>
                                            )}
                                        </div>

                                        <Separator className="bg-gray-100" />

                                        <div className="grid gap-6 md:grid-cols-2">
                                            <div className="space-y-2">
                                                <Label
                                                    htmlFor="newPassword"
                                                    className="text-[#1f2a44]"
                                                >
                                                    New Password
                                                </Label>
                                                <Input
                                                    id="newPassword"
                                                    type="password"
                                                    className="border-gray-200 focus:border-[#0f766e] focus:ring-[#0f766e]"
                                                    {...registerPassword("newPassword", {
                                                        required: "New password is required",
                                                        minLength: {
                                                            value: 6,
                                                            message:
                                                                "Must be at least 6 characters",
                                                        },
                                                    })}
                                                />
                                                {passwordErrors.newPassword && (
                                                    <p className="text-xs text-red-500">
                                                        {passwordErrors.newPassword.message}
                                                    </p>
                                                )}
                                            </div>

                                            <div className="space-y-2">
                                                <Label
                                                    htmlFor="confirmPassword"
                                                    className="text-[#1f2a44]"
                                                >
                                                    Confirm Password
                                                </Label>
                                                <Input
                                                    id="confirmPassword"
                                                    type="password"
                                                    className="border-gray-200 focus:border-[#0f766e] focus:ring-[#0f766e]"
                                                    {...registerPassword("confirmPassword", {
                                                        required: "Please confirm your password",
                                                    })}
                                                />
                                            </div>
                                        </div>
                                    </CardContent>
                                    <CardFooter className="bg-[#f7f1e7]/30 px-4 mt-6 sm:px-6 py-3 sm:py-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 sm:gap-0 rounded-b-xl">
                                        <p className="text-[10px] sm:text-xs text-[#3d465d] flex items-center gap-1.5 justify-center sm:justify-start">
                                            <Lock className="h-3 w-3" />
                                            Last changed: Never
                                        </p>
                                        <Button
                                            variant="default"
                                            type="submit"
                                            disabled={isSubmittingPassword}
                                            className="bg-[#1f2a44] hover:bg-[#0f766e] text-white transition-colors h-9 sm:h-10 text-sm"
                                        >
                                            {isSubmittingPassword && (
                                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                            )}
                                            Update Password
                                        </Button>
                                    </CardFooter>
                                </form>
                            </Card>
                        </TabsContent>
                    </Tabs>
                </div>
            </div>
        </div>
    );
}
