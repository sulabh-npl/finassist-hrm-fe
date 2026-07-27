/**
 * Example implementation of Shift Swap components
 *
 * This is a reference implementation showing how to use all three
 * shift swap components together in a complete page.
 *
 * Copy this file to your pages directory and customize as needed.
 */

import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ShiftSwapList, AvailableShifts, CreateSwapRequest } from "@/components/roster";

export default function ShiftSwapManagementPage() {
  const [activeTab, setActiveTab] = useState("requests");
  const [refreshKey, setRefreshKey] = useState(0);

  const handleRefresh = () => {
    // Force re-fetch of data by incrementing key
    setRefreshKey((prev) => prev + 1);
    console.log("Refreshing shift swap data...");
  };

  return (
    <div className="container mx-auto py-6 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Shift Swaps</h1>
          <p className="text-muted-foreground mt-1">
            Manage shift swap requests and pick up available shifts
          </p>
        </div>
        <CreateSwapRequest onSuccess={handleRefresh} />
      </div>

      {/* Tabs Navigation */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="requests">All Requests</TabsTrigger>
          <TabsTrigger value="my-requests">My Requests</TabsTrigger>
          <TabsTrigger value="available">Available Shifts</TabsTrigger>
        </TabsList>

        {/* All Requests Tab */}
        <TabsContent value="requests" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>All Swap Requests</CardTitle>
              <CardDescription>
                Review and manage all shift swap requests from your team
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ShiftSwapList key={`all-${refreshKey}`} view="all" onRefresh={handleRefresh} />
            </CardContent>
          </Card>
        </TabsContent>

        {/* My Requests Tab */}
        <TabsContent value="my-requests" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>My Requests</CardTitle>
              <CardDescription>
                View and manage your personal shift swap requests
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ShiftSwapList
                key={`my-${refreshKey}`}
                view="my-requests"
                onRefresh={handleRefresh}
              />
            </CardContent>
          </Card>
        </TabsContent>

        {/* Available Shifts Tab */}
        <TabsContent value="available" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Available Shifts</CardTitle>
              <CardDescription>
                Browse and accept shifts that are available for swapping
              </CardDescription>
            </CardHeader>
            <CardContent>
              <AvailableShifts key={`available-${refreshKey}`} onAccept={handleRefresh} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Help Section (Optional) */}
      <Card>
        <CardHeader>
          <CardTitle>How it works</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <h3 className="font-semibold">1. Request a Swap</h3>
              <p className="text-sm text-muted-foreground">
                Click "Request Shift Swap" to put one of your upcoming shifts up for swapping.
                You can target a specific employee or leave it open.
              </p>
            </div>
            <div className="space-y-2">
              <h3 className="font-semibold">2. Browse Available</h3>
              <p className="text-sm text-muted-foreground">
                Check the "Available Shifts" tab to see shifts that other employees want to
                swap. Accept any shift that works for your schedule.
              </p>
            </div>
            <div className="space-y-2">
              <h3 className="font-semibold">3. Admin Approval</h3>
              <p className="text-sm text-muted-foreground">
                All swap requests require admin approval. Admins can review requests in the
                "All Requests" tab and approve or reject them.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
