# Quick Import & Usage Guide

## 📦 Import

```typescript
import {
  CreateRosterForm,
  BulkCreateRosterForm,
  RosterRulesManager,
} from '@/components/roster';
```

## 🚀 Quick Start

### 1️⃣ CreateRosterForm - Single Entry

```tsx
<CreateRosterForm
  projectId={orgId}
  employees={employees}
  shifts={shifts}
  onSuccess={() => fetchRosters()}
/>
```

**Required Data Shape:**
```typescript
employees: { id: string; firstName: string; lastName: string }[]
shifts: { id: string; name: string; startTime: string; endTime: string }[]
```

---

### 2️⃣ BulkCreateRosterForm - Multiple Entries

```tsx
<BulkCreateRosterForm
  projectId={orgId}
  employees={employees}
  shifts={shifts}
  trigger={<Button variant="outline">Bulk Add</Button>}
  onSuccess={() => fetchRosters()}
/>
```

**Same data shape as CreateRosterForm**

---

### 3️⃣ RosterRulesManager - Manage Rules

```tsx
<RosterRulesManager
  projectId={orgId}
  rules={rules}
  onRefresh={() => fetchData()}
/>
```

**Required Data Shape:**
```typescript
rules: RosterRule[]  // from @/types/roster
```

---

## 💡 Complete Example

```tsx
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  CreateRosterForm,
  BulkCreateRosterForm,
  RosterRulesManager,
} from '@/components/roster';
import { rosterApi, employeesApi, timeSheetApi } from '@/utils/hrmApi';

export default function RosterPage() {
  const { orgId } = useParams();
  const [employees, setEmployees] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [rules, setRules] = useState([]);

  const fetchData = async () => {
    const [emp, shf, rls] = await Promise.all([
      employeesApi.list(orgId),
      timeSheetApi.listShifts(orgId),
      rosterApi.getRules(orgId),
    ]);
    setEmployees(emp.data);
    setShifts(shf.data);
    setRules(rls.data);
  };

  useEffect(() => {
    fetchData();
  }, [orgId]);

  return (
    <div>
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
      
      <RosterRulesManager
        projectId={orgId}
        rules={rules}
        onRefresh={fetchData}
      />
    </div>
  );
}
```

---

## 🎨 Custom Trigger Button

```tsx
<CreateRosterForm
  projectId={orgId}
  employees={employees}
  shifts={shifts}
  trigger={
    <Button variant="default" size="lg">
      <PlusIcon className="h-4 w-4 mr-2" />
      Add Roster
    </Button>
  }
/>
```

---

## 📋 Props Reference

### CreateRosterForm Props
| Prop | Type | Required | Description |
|------|------|----------|-------------|
| projectId | string | ✅ | Project/Organization ID |
| employees | Employee[] | ✅ | List of employees |
| shifts | Shift[] | ✅ | List of shifts |
| trigger | ReactNode | ❌ | Custom button trigger |
| onSuccess | () => void | ❌ | Success callback |

### BulkCreateRosterForm Props
| Prop | Type | Required | Description |
|------|------|----------|-------------|
| projectId | string | ✅ | Project/Organization ID |
| employees | Employee[] | ✅ | List of employees |
| shifts | Shift[] | ✅ | List of shifts |
| trigger | ReactNode | ❌ | Custom button trigger |
| onSuccess | () => void | ❌ | Success callback |

### RosterRulesManager Props
| Prop | Type | Required | Description |
|------|------|----------|-------------|
| projectId | string | ✅ | Project/Organization ID |
| rules | RosterRule[] | ✅ | List of rules |
| onRefresh | () => void | ✅ | Refresh callback |

---

## 🔧 API Calls Used

These are automatically handled by the components:

```typescript
// CreateRosterForm uses:
rosterApi.create(projectId, data)

// BulkCreateRosterForm uses:
rosterApi.bulkCreate(projectId, data)

// RosterRulesManager uses:
rosterApi.createRule(projectId, data)
rosterApi.updateRule(projectId, ruleId, data)
rosterApi.deleteRule(projectId, ruleId)
```

---

## ✨ Features Summary

| Component | Features |
|-----------|----------|
| CreateRosterForm | Single entry, auto-fills times, date picker |
| BulkCreateRosterForm | Date range, skip weekends, 90-day limit |
| RosterRulesManager | CRUD rules, 5 rule types, active/inactive toggle |

---

## 🎯 All Components Include

- ✅ Form validation
- ✅ Error handling
- ✅ Success/error toasts
- ✅ Loading states
- ✅ TypeScript types
- ✅ Dialog UI
- ✅ Responsive design

---

## 📚 More Documentation

- **Detailed Usage:** `FORM_COMPONENTS_USAGE.md`
- **Component Summary:** `NEW_COMPONENTS_SUMMARY.md`
