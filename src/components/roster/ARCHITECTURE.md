# RosterCalendar Component Architecture

## Component Tree

```mermaid
flowchart TD
    A[RosterCalendar] --> B[Card Container]
    B --> C[CardHeader]
    B --> D[CardContent]
    
    C --> E[Title & Navigation]
    C --> F[Filter Panel]
    C --> G[Shift Legend]
    
    E --> E1[Month/Year Display]
    E --> E2[Today Button]
    E --> E3[Prev/Next Buttons]
    E --> E4[Filter Toggle Button]
    
    F --> F1[Department Select]
    F --> F2[Employee Select]
    F --> F3[Shift Type Select]
    F --> F4[Clear All Button]
    
    G --> G1[Morning Badge]
    G --> G2[Afternoon Badge]
    G --> G3[Evening Badge]
    G --> G4[Night Badge]
    G --> G5[Graveyard Badge]
    
    D --> H[Error State]
    D --> I[Loading State]
    D --> J[Calendar Grid]
    
    H --> H1[Error Message]
    H --> H2[Retry Button]
    
    I --> I1[Skeleton Loaders 42x]
    
    J --> J1[Weekday Headers]
    J --> J2[Calendar Days 42x]
    
    J2 --> K[CalendarDayCell]
    K --> K1[Date Number]
    K --> K2[Shift Count Badge]
    K --> K3[Shift Cards 1-3]
    K --> K4[More Indicator]
    
    K3 --> L[Shift Card Button]
    L --> M[Employee Name]
    L --> N[Shift Type]
    
    A --> O[Dialog Component]
    O --> P[Shift Details]
    
    P --> P1[Employee Info]
    P --> P2[Shift Type Badge]
    P --> P3[Start/End Time]
    P --> P4[Status Badge]
    P --> P5[Notes Section]
    P --> P6[Swap Requests]
    
    style A fill:#4F46E5,color:#fff
    style B fill:#8B5CF6,color:#fff
    style C fill:#EC4899,color:#fff
    style D fill:#10B981,color:#fff
    style K fill:#F59E0B,color:#000
    style O fill:#3B82F6,color:#fff
```

## Data Flow

```mermaid
flowchart LR
    A[Component Mount] --> B[useEffect Triggered]
    B --> C[fetchRosters]
    C --> D{Loading}
    D -->|True| E[Show Skeletons]
    D -->|False| F[API Call]
    
    F --> G{Success?}
    G -->|Yes| H[Set Rosters State]
    G -->|No| I[Set Error State]
    
    H --> J[useMemo: calendarDays]
    J --> K[useMemo: displayCalendarDays]
    K --> L[Render Calendar Grid]
    
    I --> M[Show Error UI]
    M --> N[Retry Button]
    N --> C
    
    L --> O[User Interaction]
    O --> P{Action Type}
    
    P -->|Click Shift| Q[Open Detail Dialog]
    P -->|Filter Change| R[Update Filter State]
    P -->|Month Nav| S[Update Current Date]
    
    R --> K
    S --> B
    
    style A fill:#4ADE80
    style F fill:#FBBF24
    style G fill:#F87171
    style L fill:#60A5FA
```

## State Management

```mermaid
stateDiagram-v2
    [*] --> Mounting
    Mounting --> Loading: useEffect fires
    Loading --> LoadingData: API call started
    
    LoadingData --> Loaded: Success
    LoadingData --> Error: API Error
    
    Error --> LoadingData: User clicks Retry
    
    Loaded --> FilteringData: User applies filter
    Loaded --> NavigatingMonth: User changes month
    Loaded --> ViewingDetail: User clicks shift
    
    FilteringData --> Loaded: Filters applied
    NavigatingMonth --> Loading: Fetch new data
    ViewingDetail --> Loaded: Dialog closed
    
    Loaded --> [*]: Component unmounts
```

## User Interaction Flow

```mermaid
journey
    title User Journey: Viewing Roster Calendar
    section Initial Load
      Navigate to page: 3: User
      See loading skeletons: 4: System
      Calendar renders: 5: System
      
    section Filtering
      Click Filters button: 5: User
      Select department: 5: User
      Select employee: 5: User
      See filtered results: 5: System
      Clear filters: 4: User
      
    section Navigation
      Click Previous Month: 5: User
      See loading state: 4: System
      View previous month: 5: System
      Click Today button: 5: User
      Return to current month: 5: System
      
    section Viewing Details
      Click on shift card: 5: User
      Dialog opens: 5: System
      View employee details: 5: User
      View shift timing: 5: User
      View swap requests: 4: User
      Close dialog: 5: User
```

## Performance Optimization Points

```mermaid
mindmap
  root((Performance))
    Memoization
      useMemo for calendar days
      useMemo for filtered data
      useMemo for derived values
    Efficient Rendering
      Only re-render on state change
      Optimized date calculations
      Minimal re-fetches
    Loading Strategy
      Fetch on mount
      Fetch on month change
      No unnecessary refetches
    User Experience
      Skeleton loaders
      Instant filter feedback
      Smooth transitions
```

## Component Lifecycle

```mermaid
sequenceDiagram
    participant User
    participant Component
    participant State
    participant API
    participant Calendar
    participant Dialog
    
    User->>Component: Load page
    Component->>State: Initialize state
    Component->>API: fetchRosters()
    activate API
    State-->>Calendar: Loading = true
    Calendar-->>User: Show skeletons
    API-->>State: Return roster data
    deactivate API
    State-->>Calendar: Loading = false
    Calendar-->>User: Display calendar
    
    User->>Calendar: Click shift card
    Calendar->>Dialog: Open with roster data
    Dialog-->>User: Show details
    
    User->>Dialog: Close
    Dialog->>Calendar: Dialog closed
    
    User->>Component: Change filter
    Component->>State: Update filters
    State->>Calendar: Re-render with filters
    Calendar-->>User: Show filtered results
    
    User->>Component: Navigate month
    Component->>State: Update current date
    State->>API: fetchRosters()
    activate API
    API-->>State: Return new data
    deactivate API
    State->>Calendar: Update with new data
    Calendar-->>User: Show new month
```

## Filter Logic Flow

```mermaid
flowchart TD
    A[All Rosters] --> B{Department Filter?}
    B -->|Yes| C[Filter by Department]
    B -->|No| D[Skip]
    
    C --> E{Employee Filter?}
    D --> E
    
    E -->|Yes| F[Filter by Employee]
    E -->|No| G[Skip]
    
    F --> H{Shift Type Filter?}
    G --> H
    
    H -->|Yes| I[Filter by Shift Type]
    H -->|No| J[Skip]
    
    I --> K[Filtered Rosters]
    J --> K
    
    K --> L[Map to Calendar Days]
    L --> M[Display on Calendar]
    
    style A fill:#10B981
    style K fill:#3B82F6
    style M fill:#8B5CF6
```

## Error Handling Strategy

```mermaid
flowchart TD
    A[API Call] --> B{Success?}
    
    B -->|Yes| C[Update Rosters State]
    B -->|No| D[Catch Error]
    
    D --> E[Extract Error Message]
    E --> F[Set Error State]
    F --> G[Show Error UI]
    F --> H[Show Toast Notification]
    
    G --> I[User Sees Error]
    H --> I
    
    I --> J{User Action}
    J -->|Retry| A
    J -->|Ignore| K[Stay in Error State]
    J -->|Navigate Away| L[Component Unmounts]
    
    C --> M[Clear Error State]
    M --> N[Render Calendar]
    
    style D fill:#F87171
    style G fill:#FBBF24
    style N fill:#4ADE80
```

## Responsive Layout Strategy

```mermaid
flowchart LR
    A[Screen Size Detection] --> B{Device Type}
    
    B -->|Mobile| C[Mobile Layout]
    B -->|Tablet| D[Tablet Layout]
    B -->|Desktop| E[Desktop Layout]
    
    C --> C1[Single Column]
    C --> C2[Compact Filters]
    C --> C3[Smaller Calendar Cells]
    
    D --> D1[Two Column Filters]
    D --> D2[Full Calendar Grid]
    D --> D3[Medium Text Size]
    
    E --> E1[Three Column Filters]
    E --> E2[Full Calendar Grid]
    E --> E3[Large Text Size]
    E --> E4[All Features Visible]
    
    C1 --> F[Render UI]
    C2 --> F
    C3 --> F
    D1 --> F
    D2 --> F
    D3 --> F
    E1 --> F
    E2 --> F
    E3 --> F
    E4 --> F
    
    style C fill:#EC4899
    style D fill:#8B5CF6
    style E fill:#3B82F6
```

## Key Design Decisions

### 1. Date Calculation Strategy
- Uses 6-week (42-day) grid for consistency
- Starts week on Sunday (US standard)
- Includes days from previous/next months
- Highlights current month days differently

### 2. Filter Implementation
- Real-time filtering (no "Apply" button needed)
- Filters work independently and together
- Clear visual feedback for active filters
- Persists during month navigation

### 3. Performance Optimizations
- `useMemo` for expensive calculations
- Only re-fetch on month change
- Efficient date comparisons
- Minimal state updates

### 4. Error Recovery
- Retry mechanism for failed API calls
- Graceful degradation on errors
- User-friendly error messages
- Non-blocking error states

### 5. User Experience
- Loading skeletons prevent layout shift
- Smooth transitions between states
- Clear visual hierarchy
- Intuitive navigation patterns

---

This architecture ensures the component is:
- ✅ **Maintainable**: Clear structure and separation of concerns
- ✅ **Scalable**: Easy to extend with new features
- ✅ **Performant**: Optimized rendering and data fetching
- ✅ **Reliable**: Comprehensive error handling
- ✅ **User-Friendly**: Intuitive interactions and feedback
