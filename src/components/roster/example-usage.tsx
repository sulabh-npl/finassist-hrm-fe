/**
 * Example Usage of RosterCalendar Component
 *
 * This file demonstrates how to use the RosterCalendar component
 * in different scenarios.
 */

import { useState } from "react";
import { RosterCalendar } from "./RosterCalendar";
import type { DutyRoster } from "@/types/roster";
import { useProject } from "@/providers/project-provider";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";

// Example 1: Basic Usage
export function BasicRosterCalendar() {
  const { projectId } = useProject();

  if (!projectId) {
    return <div>No project selected</div>;
  }

  return (
    <div className="container mx-auto p-4">
      <h1 className="mb-4 text-2xl font-bold">Roster Calendar</h1>
      <RosterCalendar projectId={projectId} />
    </div>
  );
}

// Example 2: With Custom Click Handler
export function RosterCalendarWithHandler() {
  const { projectId } = useProject();
  const navigate = useNavigate();

  if (!projectId) {
    return <div>No project selected</div>;
  }

  const handleRosterClick = (roster: DutyRoster) => {
    // Option 1: Navigate to edit page
    navigate(`/dash/projects/${projectId}/hrm/roster/${roster.id}/edit`);

    // Option 2: Show toast notification
    // toast.info(`Clicked roster for ${roster.employee?.name || 'Unknown'}`);

    // Option 3: Open a custom modal
    // setSelectedRoster(roster);
    // setIsModalOpen(true);
  };

  return (
    <div className="container mx-auto p-4">
      <h1 className="mb-4 text-2xl font-bold">Interactive Roster Calendar</h1>
      <RosterCalendar projectId={projectId} onRosterClick={handleRosterClick} />
    </div>
  );
}

// Example 3: With Default Date (e.g., showing next month)
export function RosterCalendarNextMonth() {
  const { projectId } = useProject();
  const nextMonth = new Date();
  nextMonth.setMonth(nextMonth.getMonth() + 1);

  if (!projectId) {
    return <div>No project selected</div>;
  }

  return (
    <div className="container mx-auto p-4">
      <h1 className="mb-4 text-2xl font-bold">Next Month's Roster</h1>
      <RosterCalendar projectId={projectId} defaultDate={nextMonth} />
    </div>
  );
}

// Example 4: With Custom State Management
export function RosterCalendarWithState() {
  const { projectId } = useProject();
  const [selectedRoster, setSelectedRoster] = useState<DutyRoster | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  if (!projectId) {
    return <div>No project selected</div>;
  }

  const handleRosterClick = (roster: DutyRoster) => {
    setSelectedRoster(roster);
    setIsDetailsOpen(true);

    // Show a toast with the roster info
    toast.success(`Viewing shift for ${roster.employee?.name || 'Unknown'}`, {
      description: `${roster.shiftType} shift on ${new Date(roster.date).toLocaleDateString()}`,
    });
  };

  return (
    <div className="container mx-auto p-4">
      <h1 className="mb-4 text-2xl font-bold">Roster Calendar with State</h1>

      {selectedRoster && isDetailsOpen && (
        <div className="mb-4 rounded-lg border bg-muted p-4">
          <h2 className="text-lg font-semibold">Currently Selected:</h2>
          <p>Employee: {selectedRoster.employee?.name || 'Unknown'}</p>
          <p>Shift: {selectedRoster.shiftType}</p>
          <p>Date: {new Date(selectedRoster.date).toLocaleDateString()}</p>
          <button
            onClick={() => setIsDetailsOpen(false)}
            className="mt-2 rounded bg-primary px-4 py-2 text-primary-foreground"
          >
            Close
          </button>
        </div>
      )}

      <RosterCalendar projectId={projectId} onRosterClick={handleRosterClick} />
    </div>
  );
}

// Example 5: Multiple Calendars (e.g., comparing two months)
export function CompareRosterCalendars() {
  const { projectId } = useProject();
  const currentMonth = new Date();
  const nextMonth = new Date();
  nextMonth.setMonth(nextMonth.getMonth() + 1);

  if (!projectId) {
    return <div>No project selected</div>;
  }

  return (
    <div className="container mx-auto p-4">
      <h1 className="mb-6 text-2xl font-bold">Compare Rosters</h1>

      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <h2 className="mb-2 text-xl font-semibold">Current Month</h2>
          <RosterCalendar projectId={projectId} defaultDate={currentMonth} />
        </div>

        <div>
          <h2 className="mb-2 text-xl font-semibold">Next Month</h2>
          <RosterCalendar projectId={projectId} defaultDate={nextMonth} />
        </div>
      </div>
    </div>
  );
}

// Example 6: In a Page with Tabs
export function RosterCalendarInTabs() {
  const { projectId } = useProject();
  const [activeTab, setActiveTab] = useState<'calendar' | 'list'>('calendar');

  if (!projectId) {
    return <div>No project selected</div>;
  }

  return (
    <div className="container mx-auto p-4">
      <h1 className="mb-4 text-2xl font-bold">Roster Management</h1>

      {/* Simple Tab Navigation */}
      <div className="mb-4 flex gap-2 border-b">
        <button
          onClick={() => setActiveTab('calendar')}
          className={`px-4 py-2 ${
            activeTab === 'calendar'
              ? 'border-b-2 border-primary font-semibold'
              : 'text-muted-foreground'
          }`}
        >
          Calendar View
        </button>
        <button
          onClick={() => setActiveTab('list')}
          className={`px-4 py-2 ${
            activeTab === 'list'
              ? 'border-b-2 border-primary font-semibold'
              : 'text-muted-foreground'
          }`}
        >
          List View
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === 'calendar' ? (
        <RosterCalendar projectId={projectId} />
      ) : (
        <div className="rounded-lg border p-4">
          <p className="text-muted-foreground">
            List view would go here...
          </p>
        </div>
      )}
    </div>
  );
}
