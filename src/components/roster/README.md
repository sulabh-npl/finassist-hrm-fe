# Shift Swap Components

Production-ready React components for managing shift swaps in the roster system.

## Components

### 1. ShiftSwapList

Displays a list of shift swap requests with filtering and management capabilities.

#### Features
- View all swap requests or user-specific requests
- Search by employee name or reason
- Filter by status (PENDING, APPROVED, REJECTED, EXPIRED)
- Admin approval/rejection with reason
- Employee cancellation of pending requests
- Status badges with icons
- Detailed shift information display

#### Usage

```tsx
import { ShiftSwapList } from "@/components/roster";

// View all swap requests (admin view)
<ShiftSwapList view="all" onRefresh={handleRefresh} />

// View user's own requests
<ShiftSwapList view="my-requests" onRefresh={handleRefresh} />
```

#### Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `view` | `"all" \| "my-requests"` | `"all"` | Determines which requests to display |
| `onRefresh` | `() => void` | - | Callback fired after successful actions |

#### Permissions
- **Admin**: Can approve/reject any pending request
- **Employee**: Can cancel their own pending requests

---

### 2. AvailableShifts

Browse and accept available shifts that others have put up for swapping.

#### Features
- Grid display of available shifts
- Filter by date range and shift type
- Detailed shift information cards
- Confirmation dialog before accepting
- Visual shift type badges
- Duration calculation
- Empty state with helpful message

#### Usage

```tsx
import { AvailableShifts } from "@/components/roster";

<AvailableShifts onAccept={handleAcceptSuccess} />
```

#### Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `onAccept` | `() => void` | - | Callback fired after successfully accepting a shift |

#### Shift Information Displayed
- Shift type (MORNING, AFTERNOON, EVENING, NIGHT, GRAVEYARD)
- Date and time
- Duration
- Original employee name
- Shift name (if available)
- Notes (if any)

---

### 3. CreateSwapRequest

Modal dialog for creating a new shift swap request.

#### Features
- Select from user's upcoming shifts
- Optional target employee selection
- Open requests (any employee can accept)
- Reason field (optional, 500 char max)
- Detailed preview of selected shift
- Form validation
- Auto-fetch upcoming shifts and employee list

#### Usage

```tsx
import { CreateSwapRequest } from "@/components/roster";

// With default button trigger
<CreateSwapRequest onSuccess={handleCreateSuccess} />

// With custom trigger
<CreateSwapRequest
  trigger={<Button variant="outline">Custom Button</Button>}
  onSuccess={handleCreateSuccess}
/>
```

#### Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `trigger` | `React.ReactNode` | Default button | Custom trigger element |
| `onSuccess` | `() => void` | - | Callback fired after successful creation |

#### Request Types
1. **Open Request**: Any employee can accept (targetId not specified)
2. **Targeted Request**: Specific employee must accept (targetId specified)

---

## Complete Example Page

Here's a complete example of a shift swap management page:

```tsx
import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ShiftSwapList,
  AvailableShifts,
  CreateSwapRequest,
} from "@/components/roster";

export default function ShiftSwapPage() {
  const [activeTab, setActiveTab] = useState("requests");

  const handleRefresh = () => {
    // Refresh logic here
    console.log("Refreshing...");
  };

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Shift Swaps</h1>
          <p className="text-muted-foreground">
            Manage shift swap requests and pick up available shifts
          </p>
        </div>
        <CreateSwapRequest onSuccess={handleRefresh} />
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="requests">All Requests</TabsTrigger>
          <TabsTrigger value="my-requests">My Requests</TabsTrigger>
          <TabsTrigger value="available">Available Shifts</TabsTrigger>
        </TabsList>

        <TabsContent value="requests" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>All Swap Requests</CardTitle>
              <CardDescription>
                Review and manage all shift swap requests
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ShiftSwapList view="all" onRefresh={handleRefresh} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="my-requests" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>My Requests</CardTitle>
              <CardDescription>
                View and manage your shift swap requests
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ShiftSwapList view="my-requests" onRefresh={handleRefresh} />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="available" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Available Shifts</CardTitle>
              <CardDescription>
                Browse and accept shifts available for swapping
              </CardDescription>
            </CardHeader>
            <CardContent>
              <AvailableShifts onAccept={handleRefresh} />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
```

---

## API Integration

All components use the `shiftSwapApi` from `@/utils/hrmApi`:

- `shiftSwapApi.list(projectId, filters)` - Get all swap requests
- `shiftSwapApi.getMyRequests(projectId)` - Get user's requests
- `shiftSwapApi.getAvailable(projectId, filters)` - Get available shifts
- `shiftSwapApi.create(projectId, data)` - Create swap request
- `shiftSwapApi.accept(projectId, id)` - Accept a shift
- `shiftSwapApi.approve(projectId, id, data)` - Approve/reject request
- `shiftSwapApi.cancel(projectId, id)` - Cancel request

---

## Types

Components use types from `@/types/roster`:

```typescript
import type {
  DutyRoster,
  ShiftSwapRequest,
  ShiftSwapStatus,
  ShiftType,
  CreateShiftSwapInput,
} from "@/types/roster";
```

### Key Types

- **ShiftSwapStatus**: `"PENDING" | "APPROVED" | "REJECTED" | "EXPIRED"`
- **ShiftType**: `"MORNING" | "AFTERNOON" | "EVENING" | "NIGHT" | "GRAVEYARD"`

---

## Styling

All components use:
- **shadcn/ui** components
- **TailwindCSS** for styling
- **Lucide React** icons
- Responsive design (mobile-first)

---

## Error Handling

All components include:
- Try-catch blocks for API calls
- User-friendly error toasts
- Loading states
- Empty states
- Form validation

---

## Accessibility

- Semantic HTML
- ARIA labels
- Keyboard navigation
- Focus management
- Screen reader friendly

---

## Best Practices

1. **Always provide callbacks**: Use `onRefresh`, `onSuccess`, `onAccept` to keep parent components in sync
2. **Permission checks**: Use `isOwner` from `useOrg()` to conditionally render admin features
3. **Loading states**: All async operations show loading indicators
4. **Confirmation dialogs**: Critical actions (approve, reject, cancel) require confirmation
5. **Validation**: Forms validate required fields and show helpful error messages

---

## Troubleshooting

### Components not refreshing
Make sure to pass refresh callbacks and call them in parent components.

### Permission issues
Check that `useOrg()` and `useAuth()` are properly configured and the user has the correct access level.

### API errors
Check network tab for API responses and verify the backend endpoints are working correctly.

### Empty lists
Verify that:
- Organization ID (`orgId`) is correctly set
- Filters are not too restrictive
- Backend has data for the current organization

---

## Future Enhancements

Potential improvements:
- Real-time updates with WebSockets
- Notification system for swap updates
- Batch approval/rejection
- Export to CSV
- Calendar integration
- Conflict detection
- Automated matching suggestions
