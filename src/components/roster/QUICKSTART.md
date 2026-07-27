# Quick Start Guide - Shift Swap Components

Get up and running with the shift swap components in 5 minutes.

## Installation

The components are already installed in your project at:
```
finassist-frontend/src/components/roster/
```

## Basic Setup

### 1. Import Components

```tsx
import { ShiftSwapList, AvailableShifts, CreateSwapRequest } from "@/components/roster";
```

### 2. Use in Your Page

```tsx
export default function MyShiftSwapPage() {
  return (
    <div className="container py-6 space-y-6">
      {/* Create new swap request button */}
      <CreateSwapRequest onSuccess={() => console.log("Request created!")} />
      
      {/* View all swap requests (admin) */}
      <ShiftSwapList view="all" />
      
      {/* View available shifts to pick up */}
      <AvailableShifts onAccept={() => console.log("Shift accepted!")} />
    </div>
  );
}
```

## Complete Example

See `EXAMPLE_PAGE.tsx` for a full working example with tabs and all features.

## Component Overview

### ShiftSwapList
**Purpose**: Display and manage swap requests  
**Best for**: Admin dashboard, employee's personal requests view  
**Key feature**: Approve/reject (admin) or cancel (employee)

### AvailableShifts
**Purpose**: Browse and accept open shifts  
**Best for**: Employee shift pickup page  
**Key feature**: Card-based grid with filters

### CreateSwapRequest
**Purpose**: Create new swap requests  
**Best for**: Modal trigger button anywhere  
**Key feature**: Auto-loads user's upcoming shifts

## Quick Implementations

### Scenario 1: Admin Dashboard
```tsx
function AdminDashboard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Pending Swap Requests</CardTitle>
      </CardHeader>
      <CardContent>
        <ShiftSwapList view="all" />
      </CardContent>
    </Card>
  );
}
```

### Scenario 2: Employee Portal
```tsx
function EmployeePortal() {
  const [refreshKey, setRefreshKey] = useState(0);
  
  return (
    <div className="space-y-6">
      <div className="flex justify-between">
        <h1>My Shifts</h1>
        <CreateSwapRequest onSuccess={() => setRefreshKey(k => k + 1)} />
      </div>
      
      <Tabs defaultValue="requests">
        <TabsList>
          <TabsTrigger value="requests">My Requests</TabsTrigger>
          <TabsTrigger value="available">Available Shifts</TabsTrigger>
        </TabsList>
        
        <TabsContent value="requests">
          <ShiftSwapList 
            key={refreshKey} 
            view="my-requests" 
            onRefresh={() => setRefreshKey(k => k + 1)} 
          />
        </TabsContent>
        
        <TabsContent value="available">
          <AvailableShifts onAccept={() => setRefreshKey(k => k + 1)} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
```

### Scenario 3: Inline Button
```tsx
function ShiftCard({ shift }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{shift.name}</CardTitle>
      </CardHeader>
      <CardFooter>
        <CreateSwapRequest 
          trigger={<Button variant="outline">Swap This Shift</Button>}
          onSuccess={() => toast({ title: "Request sent!" })}
        />
      </CardFooter>
    </Card>
  );
}
```

## Common Patterns

### Pattern 1: Refresh on Action
```tsx
const [key, setKey] = useState(0);
const refresh = () => setKey(k => k + 1);

<ShiftSwapList key={key} onRefresh={refresh} />
```

### Pattern 2: Tab-based Navigation
```tsx
const [tab, setTab] = useState("all");

<Tabs value={tab} onValueChange={setTab}>
  <TabsContent value="all">
    <ShiftSwapList view="all" />
  </TabsContent>
  <TabsContent value="mine">
    <ShiftSwapList view="my-requests" />
  </TabsContent>
</Tabs>
```

### Pattern 3: Custom Trigger
```tsx
<CreateSwapRequest 
  trigger={
    <Button variant="ghost" size="icon">
      <CalendarClock className="h-4 w-4" />
    </Button>
  }
/>
```

## Props Quick Reference

### ShiftSwapList
- `view`: `"all"` or `"my-requests"`
- `onRefresh`: Callback after actions

### AvailableShifts
- `onAccept`: Callback after accepting shift

### CreateSwapRequest
- `trigger`: Custom button (optional)
- `onSuccess`: Callback after creating request

## Permissions

- **Admin** (`isOwner === true`): Can approve/reject any request
- **Employee**: Can create requests, accept shifts, cancel own requests

## Styling

All components use your existing theme:
- TailwindCSS classes
- shadcn/ui components
- Lucide React icons

No additional CSS needed!

## Troubleshooting

**Components not loading?**
- Check that `orgId` is available (via `useOrg()`)
- Verify API endpoints are working
- Check browser console for errors

**No data showing?**
- Verify organization has roster data
- Check filter settings
- Ensure user has proper permissions

**Styling looks off?**
- Ensure TailwindCSS is configured
- Check that shadcn/ui components are installed
- Verify `@/` path alias is working

## Next Steps

1. Copy `EXAMPLE_PAGE.tsx` to your pages directory
2. Customize the layout and styling
3. Add to your routing configuration
4. Test with real data
5. Deploy!

## Need Help?

- Check `README.md` for detailed documentation
- Review `EXAMPLE_PAGE.tsx` for complete implementation
- Inspect component source code for customization options

---

**Pro Tip**: Start with the example page and gradually customize it to fit your needs!
