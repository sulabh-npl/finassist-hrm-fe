# Roster Form Components Usage Guide

This guide shows how to use the three new roster form components.

## Components

1. **CreateRosterForm** - Single roster entry creation
2. **BulkCreateRosterForm** - Bulk roster entry creation
3. **RosterRulesManager** - Manage roster rules

## Installation

All components are exported from the roster components index:

```typescript
import {
  CreateRosterForm,
  BulkCreateRosterForm,
  RosterRulesManager,
} from '@/components/roster';
```

## Usage Examples

### 1. CreateRosterForm

Creates a single roster entry with date, shift, employee, and shift type.

```typescript
import { CreateRosterForm } from '@/components/roster';

function MyPage() {
  const projectId = "project-123";
  const employees = [
    { id: "1", firstName: "John", lastName: "Doe" },
    { id: "2", firstName: "Jane", lastName: "Smith" }
  ];
  const shifts = [
    { id: "shift-1", name: "Morning Shift", startTime: "08:00", endTime: "16:00" },
    { id: "shift-2", name: "Night Shift", startTime: "20:00", endTime: "04:00" }
  ];

  return (
    <CreateRosterForm
      projectId={projectId}
      employees={employees}
      shifts={shifts}
      onSuccess={() => {
        console.log('Roster created!');
        // Refresh your roster list
      }}
    />
  );
}
```

**Props:**
- `projectId` (string) - The project/organization ID
- `employees` (array) - List of employees with id, firstName, lastName
- `shifts` (array) - List of shifts with id, name, startTime, endTime
- `trigger` (ReactNode, optional) - Custom button trigger
- `onSuccess` (function, optional) - Callback when roster is created

**Features:**
- Auto-fills start/end times based on selected shift and date
- Form validation with error messages
- Success/error toast notifications
- Dialog-based UI

---

### 2. BulkCreateRosterForm

Creates multiple roster entries for a date range.

```typescript
import { BulkCreateRosterForm } from '@/components/roster';

function MyPage() {
  const projectId = "project-123";
  const employees = [
    { id: "1", firstName: "John", lastName: "Doe" },
    { id: "2", firstName: "Jane", lastName: "Smith" }
  ];
  const shifts = [
    { id: "shift-1", name: "Morning Shift", startTime: "08:00", endTime: "16:00" }
  ];

  return (
    <BulkCreateRosterForm
      projectId={projectId}
      employees={employees}
      shifts={shifts}
      trigger={<Button variant="outline">Bulk Add</Button>}
      onSuccess={() => {
        console.log('Bulk roster created!');
      }}
    />
  );
}
```

**Props:**
- `projectId` (string) - The project/organization ID
- `employees` (array) - List of employees
- `shifts` (array) - List of shifts
- `trigger` (ReactNode, optional) - Custom button trigger
- `onSuccess` (function, optional) - Callback when rosters are created

**Features:**
- Date range selection (max 90 days)
- Skip weekends option
- Date validation (end date must be after start date)
- Success/error toast notifications

---

### 3. RosterRulesManager

Manages roster rules with CRUD operations.

```typescript
import { RosterRulesManager } from '@/components/roster';

function MyPage() {
  const projectId = "project-123";
  const [rules, setRules] = useState<RosterRule[]>([]);

  const fetchRules = async () => {
    const response = await rosterApi.getRules(projectId);
    setRules(response.data);
  };

  useEffect(() => {
    fetchRules();
  }, []);

  return (
    <RosterRulesManager
      projectId={projectId}
      rules={rules}
      onRefresh={fetchRules}
    />
  );
}
```

**Props:**
- `projectId` (string) - The project/organization ID
- `rules` (array) - List of roster rules
- `onRefresh` (function) - Callback to refresh rules list

**Rule Types:**
- `MAX_CONSECUTIVE_NIGHTS` - Maximum consecutive night shifts
- `MIN_DAYS_OFF` - Minimum days off per week
- `MAX_SHIFTS_PER_WEEK` - Maximum shifts per week
- `MAX_HOURS_PER_WEEK` - Maximum working hours per week
- `MIN_HOURS_BETWEEN_SHIFTS` - Minimum hours between shifts

**Features:**
- Create, edit, delete rules
- Active/inactive toggle
- Rule-specific value inputs with validation
- Card-based rule display
- Confirmation dialog for deletion

---

## Complete Integration Example

```typescript
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  CreateRosterForm,
  BulkCreateRosterForm,
  RosterRulesManager,
} from '@/components/roster';
import { rosterApi, employeesApi, timeSheetApi } from '@/utils/hrmApi';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export default function RosterPage() {
  const { orgId } = useParams();
  const [employees, setEmployees] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    try {
      const [employeesRes, shiftsRes, rulesRes] = await Promise.all([
        employeesApi.list(orgId),
        timeSheetApi.listShifts(orgId),
        rosterApi.getRules(orgId),
      ]);
      setEmployees(employeesRes.data);
      setShifts(shiftsRes.data);
      setRules(rulesRes.data);
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (orgId) {
      fetchData();
    }
  }, [orgId]);

  if (loading) return <div>Loading...</div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Roster Management</h1>
        <div className="flex gap-2">
          <CreateRosterForm
            projectId={orgId}
            employees={employees}
            shifts={shifts}
            onSuccess={fetchData}
          />
          <BulkCreateRosterForm
            projectId={orgId}
            employees={employees}
            shifts={shifts}
            onSuccess={fetchData}
          />
        </div>
      </div>

      <Tabs defaultValue="roster">
        <TabsList>
          <TabsTrigger value="roster">Roster Calendar</TabsTrigger>
          <TabsTrigger value="rules">Rules</TabsTrigger>
        </TabsList>

        <TabsContent value="roster">
          {/* Your roster calendar component */}
        </TabsContent>

        <TabsContent value="rules">
          <RosterRulesManager
            projectId={orgId}
            rules={rules}
            onRefresh={fetchData}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
```

## API Integration

All components use the `rosterApi` from `@/utils/hrmApi`:

```typescript
// Create single roster
rosterApi.create(projectId, data);

// Create bulk roster
rosterApi.bulkCreate(projectId, data);

// Get rules
rosterApi.getRules(projectId);

// Create rule
rosterApi.createRule(projectId, data);

// Update rule
rosterApi.updateRule(projectId, ruleId, data);

// Delete rule
rosterApi.deleteRule(projectId, ruleId);
```

## TypeScript Types

All components use properly typed interfaces from `@/types/roster`:

- `CreateRosterInput`
- `BulkCreateRosterInput`
- `CreateRosterRuleInput`
- `RosterRule`
- `RosterRuleType`
- `ShiftType`

## Validation Rules

### CreateRosterForm
- Employee: Required
- Shift: Required
- Date: Required
- Shift Type: Required
- Notes: Optional

### BulkCreateRosterForm
- Employee: Required
- Shift: Required
- Start Date: Required, must be before end date
- End Date: Required, must be after start date
- Date Range: Max 90 days
- Shift Type: Required
- Skip Weekends: Optional
- Notes: Optional

### RosterRulesManager
- Rule Name: Required
- Rule Type: Required
- Rule Value: Required, varies by type:
  - MAX_CONSECUTIVE_NIGHTS: Min 1
  - MIN_DAYS_OFF: Min 1, Max 7
  - MAX_SHIFTS_PER_WEEK: Min 1
  - MAX_HOURS_PER_WEEK: Min 1
  - MIN_HOURS_BETWEEN_SHIFTS: Min 1

## Toast Notifications

All forms show appropriate toast notifications:
- Success: "Roster entry created successfully", "Rule updated successfully", etc.
- Error: Error message from API or generic fallback
- Uses `sonner` toast library

## Customization

### Custom Trigger Button

```typescript
<CreateRosterForm
  projectId={projectId}
  employees={employees}
  shifts={shifts}
  trigger={
    <Button variant="default" size="lg">
      <Plus className="h-4 w-4 mr-2" />
      Add New Roster
    </Button>
  }
/>
```

### Styling

All components use shadcn/ui components and respect the application's theme. Classes can be extended using Tailwind CSS.
