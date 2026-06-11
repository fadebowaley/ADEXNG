import React, { useState, useEffect, useMemo, useRef } from "react";
import {
  LayoutDashboard,
  ReceiptText,
  Users,
  LineChart,
  Lock,
  LogOut,
  Plus,
  Search,
  Menu,
  X,
  ChevronRight,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  FileText,
  Filter,
  RefreshCw,
  SlidersHorizontal,
  DollarSign,
  Briefcase,
  AlertCircle,
  Info,
  Layers,
  ChevronDown,
  UserCheck,
  TrendingUp,
  Download,
  Fuel,
  ArrowUpRight,
  ArrowDownRight,
  Wallet,
  MapPin,
  Map,
  Play,
  Pause,
  Square,
  Navigation,
  History,
  Car,
  CircleDot,
  Eye,
  Sliders,
  Calendar,
  Settings,
  User,
  ShieldCheck,
  Smartphone,
  Camera,
  Trash2,
  Check,
  ChevronLeft,
  Bell,
  Globe,
  HelpCircle,
  Moon,
  Sun,
  Trophy,
  PanelLeftClose,
  PanelLeftOpen
} from "lucide-react";
import {
  AdminDashboardSnapshot,
  AuthState,
  DailyOperation,
  Driver,
  DriverEarningsSnapshot,
  ReceiptItem,
  SubmissionStatus,
  Trip,
  TripDashboardTrip,
  TripDashboardVehicle,
  Vehicle,
} from "./types";
import { GoogleTripMap } from "./components/GoogleTripMap";
import { formatLagosHumanDate, getLagosDateString } from "./utils/lagosDate";

interface Toast {
  type: "success" | "error" | "info" | "warn";
  message: string;
  id: string;
}

export default function App() {
  // PWA, Connectivity & Responsive Breakpoint states
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [pwaPrompt, setPwaPrompt] = useState<any>(null);
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);

  // Rebranding Navigation States
  const [showLogin, setShowLogin] = useState(false);

  // Offline Draft Queue State
  const [pendingSyncList, setPendingSyncList] = useState<any[]>(() => {
    const saved = localStorage.getItem("adex_pending_sync");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return [];
      }
    }
    return [];
  });

  // Auth & Session state
  const [auth, setAuth] = useState<AuthState>(() => {
    const saved = localStorage.getItem("drv_ops_auth");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return { token: null, user: null };
      }
    }
    return { token: null, user: null };
  });

  // UI Navigation states (Unified Tab Index)
  // On Mobile: maps to bottom nav tabs: 'home' | 'dailyops' | 'trips' | 'wallet' | 'profile'
  // On Desktop: maps to sidebar tabs: 'dashboard' | 'drivers' | 'vehicles' | 'trips' | 'operations' | 'tracking' | 'reports' | 'settings' | 'profile'
  const [activeTab, setActiveTab] = useState<string>("dashboard");
  const [mobileTab, setMobileTab] = useState<"home" | "dailyops" | "history" | "wallet" | "tracking" | "profile">("home");
  const [toasts, setToasts] = useState<Toast[]>([]);

  // Forms & Modal states
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [showForgotPassModal, setShowForgotPassModal] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotResult, setForgotResult] = useState("");

  const [showChangePassModal, setShowChangePassModal] = useState(false);
  const [curPassword, setCurPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [changePassLoading, setChangePassLoading] = useState(false);

  // Custom confirmation modal state
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    confirmText?: string;
    cancelText?: string;
    isDestructive?: boolean;
  }>({
    isOpen: false,
    title: "",
    message: "",
    onConfirm: () => {},
  });

  // Drivers State
  const [showAddDriverModal, setShowAddDriverModal] = useState(false);
  const [newDriverEmail, setNewDriverEmail] = useState("");
  const [newDriverName, setNewDriverName] = useState("");
  const [newDriverPhone, setNewDriverPhone] = useState("");
  const [newDriverVehicle, setNewDriverVehicle] = useState("");
  const [newDriverCode, setNewDriverCode] = useState("");
  const [createDriverLoading, setCreateDriverLoading] = useState(false);

  // Driver Edit State
  const [editingDriver, setEditingDriver] = useState<Driver | null>(null);
  const [editDriverName, setEditDriverName] = useState("");
  const [editDriverPhone, setEditDriverPhone] = useState("");
  const [editDriverVehicle, setEditDriverVehicle] = useState("");
  const [editDriverActive, setEditDriverActive] = useState(true);

  // Vehicles State
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [vehiclesLoading, setVehiclesLoading] = useState(false);
  const [showAddVehicleModal, setShowAddVehicleModal] = useState(false);
  const [newVehicleNumber, setNewVehicleNumber] = useState("");
  const [newVehicleType, setNewVehicleType] = useState("Sedan");
  const [newVehicleModel, setNewVehicleModel] = useState("");
  const [newVehicleDriverId, setNewVehicleDriverId] = useState("");
  const [createVehicleLoading, setCreateVehicleLoading] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [editVehicleNumber, setEditVehicleNumber] = useState("");
  const [editVehicleType, setEditVehicleType] = useState("Sedan");
  const [editVehicleModel, setEditVehicleModel] = useState("");
  const [editVehicleDriverId, setEditVehicleDriverId] = useState("");
  const [editVehicleActive, setEditVehicleActive] = useState(true);

  // Daily Operations state
  const [operations, setOperations] = useState<DailyOperation[]>([]);
  const [opsLoading, setOpsLoading] = useState(false);
  
  // Dashboard indicators state
  const [todayStats, setTodayStats] = useState({
    date: getLagosDateString(),
    totalDrivers: 0,
    submittedCount: 0,
    pendingCount: 0,
    totalIncome: 0,
    totalExpenses: 0,
    totalEarnings: 0,
    totalCashInHand: 0,
    compliancePercentage: 0,
  });
  const [statsLoading, setStatsLoading] = useState(false);
  const [driverEarnings, setDriverEarnings] = useState<DriverEarningsSnapshot | null>(null);
  const [adminDashboard, setAdminDashboard] = useState<AdminDashboardSnapshot | null>(null);
  const [dashboardLoading, setDashboardLoading] = useState(false);

  // Driver drop-down
  const [availDrivers, setAvailDrivers] = useState<Driver[]>([]);
  const [driversLoading, setDriversLoading] = useState(false);

  // Selected date for filters
  const [summaryDate, setSummaryDate] = useState(getLagosDateString());

  // Operational Wizard Form State (Mobile multi-step wizard)
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [selectedDriverId, setSelectedDriverId] = useState("");
  const [showAdminAddLog, setShowAdminAddLog] = useState(false);
  const [selectedDate, setSelectedDate] = useState(getLagosDateString());
  const [uberPay, setUberPay] = useState<number | "">("");
  const [offlinePay, setOfflinePay] = useState<number | "">("");
  const [fuel, setFuel] = useState<number | "">("");
  const [otherExpenses, setOtherExpenses] = useState<number | "">("");
  const [cashCollected, setCashCollected] = useState<number | "">("");
  const [cashDeposit, setCashDeposit] = useState<number | "">("");
  const [cashBefore, setCashBefore] = useState<number>(0);
  const [opNotes, setOpNotes] = useState("");
  const [isSubmittingForm, setIsSubmittingForm] = useState(false);
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);

  // Receipts multi-step state
  const [receiptsList, setReceiptsList] = useState<ReceiptItem[]>([]);
  const [activeReceiptCategory, setActiveReceiptCategory] = useState<string>("Fuel");
  const [activeReceiptAmount, setActiveReceiptAmount] = useState<number | "">("");
  const [activeReceiptPhoto, setActiveReceiptPhoto] = useState<string | null>(null);
  const [editingOperationId, setEditingOperationId] = useState<string | null>(null);
  const [submittedSuccessOperation, setSubmittedSuccessOperation] = useState<any | null>(null);

  // Review Modal State (Admin)
  const [reviewingOp, setReviewingOp] = useState<DailyOperation | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [reviewLoading, setReviewLoading] = useState(false);

  // Profile Edit State
  const [profileName, setProfileName] = useState("");
  const [profilePhone, setProfilePhone] = useState("");
  const [profileSaving, setProfileSaving] = useState(false);

  // Premium Profile States
  const [isDarkMode, setIsDarkMode] = useState(() => localStorage.getItem("adex_theme") === "dark");
  const [showEditProfileModal, setShowEditProfileModal] = useState(false);
  const [showNotificationModal, setShowNotificationModal] = useState(false);
  const [showSecurityModal, setShowSecurityModal] = useState(false);
  const [showLanguageModal, setShowLanguageModal] = useState(false);
  const [showSupportModal, setShowSupportModal] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  // Preference Settings
  const [pushNotifications, setPushNotifications] = useState(true);
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [language, setLanguage] = useState("English");
  const [twoFactorAuth, setTwoFactorAuth] = useState(false);

  useEffect(() => {
    if (auth.user) {
      setProfileName(auth.user.name || "");
      setProfilePhone(auth.user.phone || "");
    }
  }, [auth.user]);

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("adex_theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("adex_theme", "light");
    }
  }, [isDarkMode]);

  // Reports Table & Filter State
  const [reportStartDate, setReportStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return getLagosDateString(d);
  });
  const [reportEndDate, setReportEndDate] = useState(getLagosDateString());
  const [reportStatus, setReportStatus] = useState<string>("");
  const [reportDriverId, setReportDriverId] = useState<string>("");
  const [reportData, setReportData] = useState<any>({
    aggregates: { totalIncome: 0, totalExpenses: 0, totalEarnings: 0, totalCashCollected: 0, totalCashDeposited: 0, totalCashInHand: 0, recordCount: 0 },
    driverPerformance: [],
  });
  const [reportsLoading, setReportsLoading] = useState(false);

  // Report Grid Sorting & Search
  const [reportsSearch, setReportsSearch] = useState("");
  const [reportsSortKey, setReportsSortKey] = useState<string>("date");
  const [reportsSortOrder, setReportsSortOrder] = useState<"asc" | "desc">("desc");
  const [reportsPage, setReportsPage] = useState(1);
  const reportsPerPage = 10;

  // Search/Filters in Tables
  const [driverSearch, setDriverSearch] = useState("");
  const [vehicleSearch, setVehicleSearch] = useState("");
  const [operationsStatusFilter, setOperationsStatusFilter] = useState("");

  // --- GPS Location Tracking & Vehicle Monitoring states ---
  const [gpsEnabled, setGpsEnabled] = useState(false);
  const [gpsStatus, setGpsStatus] = useState<"Disabled" | "Tracking" | "Denied" | "Error">("Disabled");
  const [lastSavedGpsCoords, setLastSavedGpsCoords] = useState<{ latitude: number, longitude: number, timestamp: string } | null>(null);
  const [activeTrip, setActiveTrip] = useState<Trip | null>(null);
  const [tripList, setTripList] = useState<Trip[]>([]);
  const [tripsLoading, setTripsLoading] = useState(false);
  const [startTripLoading, setStartTripLoading] = useState(false);
  const [completeTripLoading, setCompleteTripLoading] = useState(false);
  
  // Location Map View States (Admin Only)
  const [liveVehicles, setLiveVehicles] = useState<any[]>([]);
  const [liveVehiclesLoading, setLiveVehiclesLoading] = useState(false);
  const [selectedLiveVehicle, setSelectedLiveVehicle] = useState<TripDashboardVehicle | null>(null);
  const [replayDriverId, setReplayDriverId] = useState("");
  const [replayDate, setReplayDate] = useState(getLagosDateString());
  const [replayHistory, setReplayHistory] = useState<any[]>([]);
  const [replayHistoryLoading, setReplayHistoryLoading] = useState(false);
  const [isReplaying, setIsReplaying] = useState(false);
  const [replayIndex, setReplayIndex] = useState(0);
  const [trackingMapApiKey, setTrackingMapApiKey] = useState<string | null>(null);
  const [trackingMapConfigured, setTrackingMapConfigured] = useState(false);
  const [tripDashboardTrips, setTripDashboardTrips] = useState<TripDashboardTrip[]>([]);
  const [tripDashboardSummary, setTripDashboardSummary] = useState({
    totalTrips: 0,
    activeTrips: 0,
    completedTrips: 0,
    pausedTrips: 0,
    totalDistance: 0,
  });
  const [selectedDashboardTrip, setSelectedDashboardTrip] = useState<TripDashboardTrip | null>(null);
  const [trackingViewMode, setTrackingViewMode] = useState<"live" | "history">("live");
  const [trackingStatusFilter, setTrackingStatusFilter] = useState("All");
  const [trackingDriverFilter, setTrackingDriverFilter] = useState("");
  const [trackingDateFilter, setTrackingDateFilter] = useState("");
  const [desktopSidebarCollapsed, setDesktopSidebarCollapsed] = useState(false);

  // Authorized Layout Design
  const isAdmin = auth.user?.role === "Admin";

  // Safe API Wrapper with default token credentials
  const fetchApi = async (endpoint: string, options: RequestInit = {}) => {
    const headers = {
      "Content-Type": "application/json",
      ...(auth.token ? { Authorization: `Bearer ${auth.token}` } : {}),
      ...((options.headers as any) || {}),
    };

    try {
      const response = await fetch(endpoint, { ...options, headers });
      const text = await response.text();
      const data = text ? JSON.parse(text) : {};
      if (!response.ok) {
        throw new Error(data.error || `Request failed with status ${response.status}`);
      }
      return data;
    } catch (e: any) {
      console.error(`API Error [${endpoint}]:`, e);
      throw e;
    }
  };

  // Toast notifier utility
  const showToast = (type: "success" | "error" | "info" | "warn", message: string) => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  // Helper date formatted string
  const getReadableTodayString = () => {
    return new Intl.DateTimeFormat("en-US", {
      timeZone: "Africa/Lagos",
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    }).format(new Date());
  };

  const getTodaySubmissionStatus = () => {
    const todayStr = getLagosDateString();
    const todayOp = operations.find((op: any) => op.date === todayStr);
    return todayOp ? todayOp.status : "Pending";
  };

  // PWA trigger utility
  const triggerPwaInstall = () => {
    if (pwaPrompt) {
      pwaPrompt.prompt();
      pwaPrompt.userChoice.then((choice: any) => {
        if (choice.outcome === "accepted") {
          showToast("success", "DriverOps app successfully installed as a homescreen PWA widget!");
        }
        setPwaPrompt(null);
      });
    }
  };

  // Stepper Preview Calculations
  const previewIncome = (Number(uberPay) || 0) + (Number(offlinePay) || 0);
  const previewExpenses = (Number(fuel) || 0) + (Number(otherExpenses) || 0);
  const previewEarnings = previewIncome - previewExpenses;
  const previewCollected = Number(cashCollected) || 0;
  const previewDeposit = Number(cashDeposit) || 0;
  const previewCashInHand = previewCollected - previewDeposit + cashBefore;
  const totalWizardSteps = 6;
  const wizardStepMeta = [
    { step: 1, eyebrow: "Income", title: "Record shift income", description: "Capture online pay and physical cash rides for this shift." },
    { step: 2, eyebrow: "Expenses", title: "Record shift expenses", description: "Log petrol and miscellaneous expenses with fewer taps." },
    { step: 3, eyebrow: "Cash", title: "Physical cash flow", description: "Confirm collected cash, bank deposits, and brought-forward balance." },
    { step: 4, eyebrow: "Receipts", title: "Attach receipt proof", description: "Capture or upload receipts while the values are still fresh." },
    { step: 5, eyebrow: "Review", title: "Review statement", description: "Verify totals before dispatching the report to operations." },
    { step: 6, eyebrow: "Notes", title: "Add notes", description: "Leave operator notes that help reviewers understand the shift." },
  ] as const;
  const activeWizardStep = wizardStepMeta[currentStep - 1];
  const goToWizardStep = (step: number) => setCurrentStep(Math.min(Math.max(step, 1), totalWizardSteps));
  const latestDriverSubmission = driverEarnings?.latestSubmission || null;
  const driverPendingApproval = Boolean(latestDriverSubmission && latestDriverSubmission.status !== "Approved");
  const driverHeroValue = driverPendingApproval
    ? driverEarnings?.todaySubmittedEarnings || 0
    : driverEarnings?.todayApprovedEarnings || 0;
  const driverHeroLabel = driverPendingApproval ? "Latest submitted earnings" : "Last approved earnings";
  const filteredTrackingVehicles = useMemo(
    () =>
      trackingDriverFilter
        ? liveVehicles.filter((vehicle) => vehicle.driverId === trackingDriverFilter)
        : liveVehicles,
    [liveVehicles, trackingDriverFilter]
  );
  const filteredHistoryTrips = useMemo(
    () =>
      trackingDriverFilter
        ? tripDashboardTrips.filter((trip) => trip.driverId === trackingDriverFilter)
        : tripDashboardTrips,
    [tripDashboardTrips, trackingDriverFilter]
  );
  const mobileNavItems =
    auth.user?.role === "Admin"
      ? [
          { id: "home", label: "Home", icon: LayoutDashboard },
          { id: "dailyops", label: "Ops", icon: ReceiptText },
          { id: "tracking", label: "Tracking", icon: Map },
          { id: "history", label: "History", icon: History },
          { id: "profile", label: "Profile", icon: User },
        ]
      : [
          { id: "home", label: "Home", icon: LayoutDashboard },
          { id: "dailyops", label: "Operations", icon: ReceiptText },
          { id: "wallet", label: "Wallet", icon: Wallet },
          { id: "history", label: "History", icon: History },
          { id: "profile", label: "Profile", icon: User },
        ];

  // Viewport resize watcher
  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (mobile) {
        // Map desktop tab configurations to mobile fallback tabs
        if (activeTab === "dashboard") setMobileTab("home");
        else if (activeTab === "operations") setMobileTab("dailyops");
        else if (activeTab === "tracking" && auth.user?.role === "Admin") setMobileTab("tracking");
        else if (activeTab === "trips") setMobileTab("history");
        else if (activeTab === "reports") setMobileTab("wallet");
        else if (activeTab === "profile" || activeTab === "settings") setMobileTab("profile");
      }
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [activeTab, auth.user?.role]);

  // Connectivity Listener
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      showToast("success", "Internet connection restored. Live sync active.");
      // Auto trigger queue sync
      syncPendingDrafts();
    };
    const handleOffline = () => {
      setIsOnline(false);
      showToast("warn", "Working in offline mode. Reports will cache locally.");
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      setPwaPrompt(e);
    });

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [pendingSyncList]);

  // Geolocation watch handlers
  const lastLocationSentRef = useRef<{ latitude: number; longitude: number; time: number } | null>(null);
  const watchGpsRef = useRef<number | null>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const wizardTouchStartRef = useRef<number | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>, isCamera = false) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!isOnline) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setActiveReceiptPhoto(reader.result as string);
        showToast("success", isCamera ? "Photo captured (offline draft)!" : "Photo selected (offline draft)!");
      };
      reader.readAsDataURL(file);
      return;
    }

    setIsUploadingPhoto(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await fetch("/api/upload", {
        method: "POST",
        headers: {
          ...(auth.token ? { "Authorization": `Bearer ${auth.token}` } : {})
        },
        body: formData
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to upload file");
      }

      const data = await response.json();
      setActiveReceiptPhoto(data.url);
      showToast("success", isCamera ? "Photo captured and uploaded!" : "File uploaded successfully!");
    } catch (err: any) {
      showToast("error", err.message || "Failed uploading file");
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const fetchActiveTrip = async () => {
    if (!auth.token || auth.user?.role !== "Driver") return;
    try {
      const activeTrips = await fetchApi("/api/trips?status=Active");
      if (activeTrips && activeTrips.length > 0) {
        setActiveTrip(activeTrips[0]);
        setGpsEnabled(true);
      } else {
        setActiveTrip(null);
      }
    } catch (e) {
      console.error("Failed to load active driver trip", e);
    }
  };

  const fetchTripList = async () => {
    if (!auth.token) return;
    try {
      setTripsLoading(true);
      const data = await fetchApi("/api/trips");
      setTripList(data || []);
    } catch (e: any) {
      showToast("error", "Failed to retrieve trips log ledger");
    } finally {
      setTripsLoading(false);
    }
  };

  const handleStartTrip = async () => {
    if (!navigator.geolocation) {
      showToast("error", "Your browser does not support GPS tracking services");
      return;
    }
    setStartTripLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const body = {
            startLocation: {
              latitude: pos.coords.latitude,
              longitude: pos.coords.longitude,
              address: "Lagos Hub Grid Start"
            }
          };
          const res = await fetchApi("/api/trips/start", {
            method: "POST",
            body: JSON.stringify(body)
          });
          setActiveTrip(res.trip);
          setGpsEnabled(true);
          setGpsStatus("Tracking");
          showToast("success", "Vehicle trip started! GPS coordinates logging active.");
          fetchTripList();
        } catch (err: any) {
          showToast("error", err.message || "Failed to launch active route logging");
        } finally {
          setStartTripLoading(false);
        }
      },
      (err) => {
        setStartTripLoading(false);
        showToast("error", "GPS permissions denied. Enable location services to start your trip.");
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handlePauseTrip = async () => {
    if (!activeTrip) return;
    try {
      const res = await fetchApi(`/api/trips/${activeTrip._id}/pause`, { method: "POST" });
      setActiveTrip(res.trip);
      showToast("info", "Vehicle logging trip paused.");
      fetchTripList();
    } catch (err: any) {
      showToast("error", err.message || "Failed to pause active trip");
    }
  };

  const handleResumeTrip = async () => {
    if (!activeTrip) return;
    try {
      const res = await fetchApi(`/api/trips/${activeTrip._id}/resume`, { method: "POST" });
      setActiveTrip(res.trip);
      showToast("success", "Vehicle logging trip resumed!");
      fetchTripList();
    } catch (err: any) {
      showToast("error", err.message || "Failed to resume active trip");
    }
  };

  const handleCompleteTrip = async () => {
    if (!activeTrip) return;
    setCompleteTripLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const body = {
            endLocation: {
              latitude: pos.coords.latitude,
              longitude: pos.coords.longitude,
              address: "Lagos Hub Grid Destination"
            }
          };
          const res = await fetchApi(`/api/trips/${activeTrip._id}/complete`, {
            method: "POST",
            body: JSON.stringify(body)
          });
          setActiveTrip(null);
          showToast("success", "Trip completed successfully and archived!");
          fetchTripList();
        } catch (err: any) {
          showToast("error", err.message || "Failed to complete logging trip");
        } finally {
          setCompleteTripLoading(false);
        }
      },
      async (err) => {
        try {
          await fetchApi(`/api/trips/${activeTrip._id}/complete`, {
            method: "POST",
            body: JSON.stringify({})
          });
          setActiveTrip(null);
          showToast("success", "Trip completed without coordinate endpoint tracking.");
          fetchTripList();
        } catch (err: any) {
          showToast("error", err.message || "Failed to complete tracking trip");
        } finally {
          setCompleteTripLoading(false);
        }
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const fetchLiveVehicles = async () => {
    if (!auth.token || auth.user?.role !== "Admin") return;
    try {
      setLiveVehiclesLoading(true);
      const data = await fetchApi("/api/locations/live");
      setLiveVehicles(data || []);
    } catch (err) {
      console.warn("Failed retrieving active driver live tracking nodes", err);
    } finally {
      setLiveVehiclesLoading(false);
    }
  };

  const fetchReplayHistory = async (driverId: string, searchDate: string) => {
    if (!auth.token || !driverId) return;
    try {
      setReplayHistoryLoading(true);
      setIsReplaying(false);
      setReplayIndex(0);
      const res = await fetchApi(`/api/locations/history?driverId=${driverId}&date=${searchDate}`);
      setReplayHistory(res || []);
      if (res && res.length > 0) {
        showToast("success", `Found ${res.length} location trackpoints for this date!`);
      } else {
        showToast("info", "No historical trail trackpoints captured for this driver on selected date.");
      }
    } catch (err: any) {
      showToast("error", err.message || "Failed to load historical track coordinates");
    } finally {
      setReplayHistoryLoading(false);
    }
  };

  // Location tracking loop
  useEffect(() => {
    if (!auth.token || auth.user?.role !== "Driver" || !gpsEnabled) {
      if (watchGpsRef.current !== null) {
        navigator.geolocation.clearWatch(watchGpsRef.current);
        watchGpsRef.current = null;
      }
      setGpsStatus("Disabled");
      return;
    }

    if (!navigator.geolocation) {
      setGpsStatus("Error");
      showToast("error", "Geolocation tracking is not supported by your mobile browser.");
      return;
    }

    setGpsStatus("Tracking");

    const onLocationSuccess = async (position: GeolocationPosition) => {
      const { latitude, longitude, accuracy, speed, heading } = position.coords;
      const now = Date.now();

      const elapsedSec = lastLocationSentRef.current 
        ? (now - lastLocationSentRef.current.time) / 1000 
        : 99999;

      const isMoving = activeTrip !== null && activeTrip.status === "Active";
      const threshold = isMoving ? 20 : 60;

      let distanceShift = 0;
      if (lastLocationSentRef.current) {
        const latDiff = Math.abs(latitude - lastLocationSentRef.current.latitude);
        const lonDiff = Math.abs(longitude - lastLocationSentRef.current.longitude);
        distanceShift = latDiff + lonDiff;
      }

      if (!lastLocationSentRef.current || elapsedSec >= threshold || distanceShift > 0.0003) {
        try {
          const speedKmh = speed !== null && speed >= 0 ? speed * 3.6 : 0;
          const payload = {
            latitude,
            longitude,
            accuracy: accuracy || null,
            speed: speedKmh,
            heading: heading || 0,
            activeTripId: activeTrip?._id || null,
          };

          const updateResult = await fetchApi("/api/locations/update", {
            method: "POST",
            body: JSON.stringify(payload)
          });

          setLastSavedGpsCoords({
            latitude,
            longitude,
            timestamp: new Date().toISOString()
          });

          lastLocationSentRef.current = { latitude, longitude, time: now };

          if (activeTrip && isMoving) {
            setActiveTrip((prev: any) => {
              if (!prev) return null;
              return {
                ...prev,
                totalDistance: updateResult.totalDistance ?? prev.totalDistance,
              };
            });
          }
        } catch (err) {
          console.error("Location transmitter error:", err);
        }
      }
    };

    const onLocationError = (error: GeolocationPositionError) => {
      console.warn("Watch tracking error:", error.code, error.message);
      if (error.code === 1) {
        setGpsStatus("Denied");
        setGpsEnabled(false);
      } else {
        setGpsStatus("Error");
      }
    };

    watchGpsRef.current = navigator.geolocation.watchPosition(
      onLocationSuccess,
      onLocationError,
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 4000,
      }
    );

    return () => {
      if (watchGpsRef.current !== null) {
        navigator.geolocation.clearWatch(watchGpsRef.current);
        watchGpsRef.current = null;
      }
    };
  }, [auth.token, auth.user, gpsEnabled, activeTrip?._id, activeTrip?.status]);

  useEffect(() => {
    if (!auth.token || auth.user?.role !== "Admin" || (isMobile ? true : activeTab !== "tracking")) {
      return;
    }

    fetchLiveVehicles();
  }, [auth.token, auth.user, activeTab, isMobile]);

  useEffect(() => {
    if (!auth.token || auth.user?.role !== "Admin") {
      return;
    }
    const trackingVisible = isMobile ? mobileTab === "tracking" : activeTab === "tracking";
    if (!trackingVisible) {
      return;
    }
    loadTrackingMapConfig();
    fetchLiveVehicles();
    fetchTripDashboard();
  }, [
    auth.token,
    auth.user,
    activeTab,
    mobileTab,
    isMobile,
    trackingStatusFilter,
    trackingDriverFilter,
    trackingDateFilter,
  ]);

  // Auth sync & loader boot
  useEffect(() => {
    if (auth.token) {
      localStorage.setItem("drv_ops_auth", JSON.stringify(auth));
      loadRoleDashboard();
      loadDrivers();
      loadVehicles();
      loadOperations();
      loadReports();

      if (auth.user?.role === "Driver") {
        fetchActiveTrip();
        fetchTripList();
        setSelectedDriverId(auth.driverProfile?._id || "");
        
        // Auto-enable GPS location tracking and request permission immediately
        setGpsEnabled(true);
        if (navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(
            (pos) => {
              setGpsStatus("Tracking");
              console.log("Automatic Google location access permitted.", pos);
            },
            (err) => {
              console.warn("Automatic GPS check warning:", err.message);
              if (err.code === 1) {
                setGpsStatus("Denied");
                showToast("error", "Google Location tracking denied. Enable location services in settings.");
              } else {
                setGpsStatus("Error");
              }
            },
            { enableHighAccuracy: true, timeout: 8000 }
          );
        }
      } else if (auth.user?.role === "Admin") {
        fetchLiveVehicles();
        fetchTripDashboard();
        loadTrackingMapConfig();
      }
    } else {
      localStorage.removeItem("drv_ops_auth");
      setActiveTrip(null);
      setLiveVehicles([]);
      setGpsEnabled(false);
      setGpsStatus("Disabled");
    }
  }, [auth]);

  // Replay animation loop
  useEffect(() => {
    const replayPoints = selectedDashboardTrip?.routePoints || replayHistory;
    if (!isReplaying || replayPoints.length === 0) return;

    const interval = setInterval(() => {
      setReplayIndex((prev) => {
        if (prev >= replayPoints.length - 1) {
          setIsReplaying(false);
          showToast("success", "History route animation play completed!");
          return prev;
        }
        return prev + 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isReplaying, replayHistory, selectedDashboardTrip]);

  useEffect(() => {
    if (!filteredTrackingVehicles.length) {
      setSelectedLiveVehicle(null);
      return;
    }
    setSelectedLiveVehicle((prev) => {
      if (prev) {
        const preserved = filteredTrackingVehicles.find((vehicle) => vehicle.driverId === prev.driverId);
        if (preserved) return preserved;
      }
      return filteredTrackingVehicles[0];
    });
  }, [filteredTrackingVehicles]);

  useEffect(() => {
    if (!filteredHistoryTrips.length) {
      setSelectedDashboardTrip(null);
      return;
    }
    setSelectedDashboardTrip((prev) => {
      if (prev) {
        const preserved = filteredHistoryTrips.find((trip) => trip._id === prev._id);
        if (preserved) return preserved;
      }
      return filteredHistoryTrips[0];
    });
  }, [filteredHistoryTrips]);

  // Cash-before auto lookup
  useEffect(() => {
    if (auth.token && selectedDriverId && selectedDate) {
      fetchCashBefore(selectedDriverId, selectedDate);
    }
  }, [selectedDriverId, selectedDate, auth.token]);

  // Submissions summary loader
  const loadDashboardStats = async (dateStr: string = summaryDate) => {
    setStatsLoading(true);
    try {
      const stats = await fetchApi(`/api/monitoring/today?date=${dateStr}`);
      setTodayStats(stats);
    } catch (err: any) {
      console.warn("Failed retrieving dashboard stats", err);
    } finally {
      setStatsLoading(false);
    }
  };

  const loadDriverEarnings = async (dateStr: string = summaryDate) => {
    if (!auth.token) return;
    try {
      const snapshot = await fetchApi(`/api/monitoring/driver-earnings?date=${dateStr}`);
      setDriverEarnings(snapshot);
    } catch (err) {
      console.warn("Failed retrieving driver earnings snapshot", err);
    }
  };

  const loadAdminDashboard = async (dateStr: string = summaryDate) => {
    if (!auth.token || auth.user?.role !== "Admin") return;
    try {
      const snapshot = await fetchApi(`/api/monitoring/admin-dashboard?date=${dateStr}`);
      setAdminDashboard(snapshot);
    } catch (err) {
      console.warn("Failed retrieving admin dashboard snapshot", err);
    }
  };

  const loadRoleDashboard = async (dateStr: string = summaryDate) => {
    if (!auth.token) return;
    setDashboardLoading(true);
    try {
      if (auth.user?.role === "Driver") {
        await loadDriverEarnings(dateStr);
      } else {
        await Promise.all([loadDashboardStats(dateStr), loadAdminDashboard(dateStr)]);
      }
    } finally {
      setDashboardLoading(false);
    }
  };

  // Drivers List Loader
  const loadDrivers = async () => {
    setDriversLoading(true);
    try {
      const res = await fetchApi("/api/drivers?limit=100");
      setAvailDrivers(res.drivers || []);
    } catch (err: any) {
      console.warn("Failed retrieving drivers list", err);
    } finally {
      setDriversLoading(false);
    }
  };

  // Vehicles List Loader
  const loadVehicles = async () => {
    if (!auth.token) return;
    setVehiclesLoading(true);
    try {
      const res = await fetchApi("/api/vehicles?limit=100");
      setVehicles(res.vehicles || []);
    } catch (err: any) {
      console.warn("Failed retrieving vehicles", err);
    } finally {
      setVehiclesLoading(false);
    }
  };

  // Daily operations log loader
  const loadOperations = async () => {
    setOpsLoading(true);
    try {
      const res = await fetchApi("/api/daily-operations?limit=50");
      setOperations(res.dailyOperations || []);
    } catch (err: any) {
      console.warn("Operations history lookup failed", err);
    } finally {
      setOpsLoading(false);
    }
  };

  // Reports summary collation
  const loadReports = async () => {
    setReportsLoading(true);
    try {
      const qs = `?startDate=${reportStartDate}&endDate=${reportEndDate}&status=${reportStatus}&driverId=${reportDriverId}`;
      const res = await fetchApi(`/api/monitoring/summary${qs}`);
      setReportData(res);
    } catch (err: any) {
      console.warn("Reports collation failed", err);
    } finally {
      setReportsLoading(false);
    }
  };

  const loadTrackingMapConfig = async () => {
    if (!auth.token || auth.user?.role !== "Admin") return;
    try {
      const res = await fetchApi("/api/locations/map-config");
      setTrackingMapApiKey(res.apiKey || null);
      setTrackingMapConfigured(Boolean(res.configured));
    } catch (err) {
      console.warn("Failed retrieving Google Maps config", err);
      setTrackingMapApiKey(null);
      setTrackingMapConfigured(false);
    }
  };

  const fetchTripDashboard = async () => {
    if (!auth.token || auth.user?.role !== "Admin") return;
    try {
      setReplayHistoryLoading(true);
      const params = new URLSearchParams();
      if (trackingStatusFilter && trackingStatusFilter !== "All") params.set("status", trackingStatusFilter);
      if (trackingDriverFilter) params.set("driverId", trackingDriverFilter);
      if (trackingDateFilter) params.set("date", trackingDateFilter);
      const res = await fetchApi(`/api/trips/dashboard/summary?${params.toString()}`);
      setTripDashboardSummary(res.summary || {
        totalTrips: 0,
        activeTrips: 0,
        completedTrips: 0,
        pausedTrips: 0,
        totalDistance: 0,
      });
      setTripDashboardTrips(res.trips || []);
      setSelectedDashboardTrip((prev) => {
        if (!res.trips?.length) return null;
        const preserved = prev ? res.trips.find((trip: TripDashboardTrip) => trip._id === prev._id) : null;
        return preserved || res.trips[0];
      });
    } catch (err) {
      console.warn("Failed retrieving trip dashboard summary", err);
    } finally {
      setReplayHistoryLoading(false);
    }
  };

  // Auto lookups for preceding day Cash
  const fetchCashBefore = async (driverId: string, date: string) => {
    try {
      const res = await fetchApi(`/api/daily-operations?driverId=${driverId}`);
      if (res.dailyOperations && res.dailyOperations.length > 0) {
        const priorRecords = res.dailyOperations.filter((op: DailyOperation) => op.date < date);
        if (priorRecords.length > 0) {
          priorRecords.sort((a: any, b: any) => b.date.localeCompare(a.date));
          setCashBefore(priorRecords[0].cash.cashInHand);
          return;
        }
      }
      setCashBefore(0);
    } catch {
      setCashBefore(0);
    }
  };

  // Save/Submit Operations Logs (Rebranded Step Flow with Offline Draft Queue Support)
  const handleSaveOperation = async (status: SubmissionStatus) => {
    if (!selectedDriverId) {
      showToast("error", "Please select a valid driver profile");
      return;
    }
    if (!selectedDate) {
      showToast("error", "Please configure an operating report date");
      return;
    }

    const payload = {
      driverId: selectedDriverId,
      date: selectedDate,
      uberPay: Number(uberPay || 0),
      offlinePay: Number(offlinePay || 0),
      fuel: Number(fuel || 0),
      otherExpenses: Number(otherExpenses || 0),
      cashCollected: Number(cashCollected || 0),
      cashDeposit: Number(cashDeposit || 0),
      notes: opNotes,
      status: status,
      receipts: receiptsList
    };

    // OFFLINE SUPPORT: Queue locally if network is down
    if (!isOnline) {
      const queuedItem = {
        ...payload,
        id: "local_" + Date.now().toString(),
        createdAt: new Date().toISOString(),
        driverName: auth.user?.name || "Driver",
        driverCode: auth.driverProfile?.driverCode || "DRV",
        vehicleNumber: auth.driverProfile?.vehicleNumber || "LAG"
      };
      
      const newQueue = [...pendingSyncList, queuedItem];
      setPendingSyncList(newQueue);
      localStorage.setItem("adex_pending_sync", JSON.stringify(newQueue));
      
      showToast("info", "Offline mode: Draft saved locally. Tap sync icon when online.");
      resetWizardForm();
      setShowAdminAddLog(false);
      setSelectedDriverId("");
      if (isMobile) setMobileTab("home");
      else setActiveTab("dashboard");
      return;
    }

    setIsSubmittingForm(true);
    try {
      const response = editingOperationId
        ? await fetchApi(`/api/daily-operations/${editingOperationId}`, {
            method: "PATCH",
            body: JSON.stringify(payload),
          })
        : await fetchApi("/api/daily-operations", {
            method: "POST",
            body: JSON.stringify(payload),
          });

      showToast("success", `Operational statement dispatched as ${status}!`);
      setShowAdminAddLog(false);
      const savedOperation = response?.operation;
      if (savedOperation) {
        setEditingOperationId(savedOperation._id);
        setSubmittedSuccessOperation(savedOperation);
      }

      // Reload
      loadOperations();
      loadRoleDashboard();
      loadReports();

      if (!isMobile) {
        resetWizardForm();
        setSelectedDriverId("");
        setActiveTab("dashboard");
      }
    } catch (err: any) {
      showToast("error", err.message || "Failed to dispatch operational sheet");
    } finally {
      setIsSubmittingForm(false);
    }
  };

  const resetWizardForm = () => {
    setUberPay("");
    setOfflinePay("");
    setFuel("");
    setOtherExpenses("");
    setCashCollected("");
    setCashDeposit("");
    setOpNotes("");
    setReceiptsList([]);
    setActiveReceiptPhoto(null);
    setActiveReceiptAmount("");
    setActiveReceiptCategory("Fuel");
    setEditingOperationId(null);
    setSubmittedSuccessOperation(null);
    setCurrentStep(1);
  };

  const loadOperationIntoWizard = (operation: any, targetStep = 1) => {
    setSelectedDriverId(operation.driverId || "");
    setSelectedDate(operation.date || getLagosDateString());
    setUberPay(operation.income?.uberPay ?? "");
    setOfflinePay(operation.income?.offlinePay ?? "");
    setFuel(operation.expenses?.fuel ?? "");
    setOtherExpenses(operation.expenses?.otherExpenses ?? "");
    setCashCollected(operation.cash?.cashCollected ?? "");
    setCashDeposit(operation.cash?.cashDeposit ?? "");
    setCashBefore(operation.cash?.cashBefore ?? 0);
    setOpNotes(operation.notes || "");
    setReceiptsList(operation.receipts || []);
    setActiveReceiptPhoto(null);
    setActiveReceiptAmount("");
    setActiveReceiptCategory("Fuel");
    setEditingOperationId(operation._id || null);
    setSubmittedSuccessOperation(null);
    setCurrentStep(targetStep);
  };

  // Offline Pending Sync trigger
  const syncPendingDrafts = async () => {
    if (!isOnline || pendingSyncList.length === 0) return;
    showToast("info", `Syncing ${pendingSyncList.length} offline drafts with database...`);
    
    let successCount = 0;
    const remainingQueue = [...pendingSyncList];

    for (let i = 0; i < pendingSyncList.length; i++) {
      const draft = pendingSyncList[i];
      try {
        await fetchApi("/api/daily-operations", {
          method: "POST",
          body: JSON.stringify({
            driverId: draft.driverId,
            date: draft.date,
            uberPay: draft.uberPay,
            offlinePay: draft.offlinePay,
            fuel: draft.fuel,
            otherExpenses: draft.otherExpenses,
            cashCollected: draft.cashCollected,
            cashDeposit: draft.cashDeposit,
            notes: draft.notes,
            status: draft.status,
            receipts: draft.receipts
          })
        });
        successCount++;
        remainingQueue.shift();
      } catch (err) {
        console.error("Failed to sync item", draft.date, err);
        break; // Stop syncing remaining items to maintain sequential order
      }
    }

    setPendingSyncList(remainingQueue);
    localStorage.setItem("adex_pending_sync", JSON.stringify(remainingQueue));
    
    if (successCount > 0) {
      showToast("success", `Successfully synced ${successCount} operation sheets!`);
      loadOperations();
      loadRoleDashboard();
      loadReports();
    }
  };



  const handleAddReceipt = () => {
    if (!activeReceiptAmount) {
      showToast("error", "Please set the receipt cost amount first");
      return;
    }
    const newReceipt: ReceiptItem = {
      id: "rcpt_" + Math.random().toString(36).substr(2, 9),
      category: activeReceiptCategory,
      amount: Number(activeReceiptAmount),
      photoUrl: activeReceiptPhoto || undefined
    };
    setReceiptsList([...receiptsList, newReceipt]);
    
    // Clear inputs
    setActiveReceiptAmount("");
    setActiveReceiptPhoto(null);
    showToast("success", "Receipt added to daily list");
  };

  const handleRemoveReceipt = (id: string) => {
    setReceiptsList(receiptsList.filter(r => r.id !== id));
    showToast("info", "Receipt removed");
  };

  // Admin approvals
  const handleApproveOp = async (id: string) => {
    setReviewLoading(true);
    try {
      await fetchApi(`/api/daily-operations/${id}/approve`, { method: "POST" });
      showToast("success", "Operation metrics approved and closing cash balance logged.");
      setReviewingOp(null);
      loadOperations();
      loadRoleDashboard();
      loadReports();
    } catch (err: any) {
      showToast("error", err.message);
    } finally {
      setReviewLoading(false);
    }
  };

  // Admin rejection
  const handleRejectOp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewingOp) return;
    if (!rejectionReason) {
      showToast("error", "You must write a valid correction comment");
      return;
    }

    setReviewLoading(true);
    try {
      await fetchApi(`/api/daily-operations/${reviewingOp._id}/reject`, {
        method: "POST",
        body: JSON.stringify({ rejectionReason }),
      });
      showToast("warn", "Daily report rejected. Rejection notes sent to driver.");
      setReviewingOp(null);
      setRejectionReason("");
      loadOperations();
      loadRoleDashboard();
      loadReports();
    } catch (err: any) {
      showToast("error", err.message);
    } finally {
      setReviewLoading(false);
    }
  };

  // Auth Operations
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail || !loginPassword) {
      showToast("error", "Please provide email and password credentials");
      return;
    }

    setLoginLoading(true);
    try {
      const res = await fetchApi("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });

      setAuth({
        token: res.token,
        user: res.user,
        driverProfile: res.driverProfile,
      });

      showToast("success", `Welcome back to ADEXNG, ${res.user.name}!`);
    } catch (err: any) {
      showToast("error", err.message || "Failed to logging in");
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = () => {
    setConfirmModal({
      isOpen: true,
      title: "End Active Session",
      message: "Are you sure you want to end your active session and sign out of ADEXNG?",
      confirmText: "Yes, Sign Out",
      cancelText: "Cancel",
      isDestructive: true,
      onConfirm: () => {
        fetchApi("/api/auth/logout", { method: "POST" }).catch(() => {});
        setAuth({ token: null, user: null });
        setActiveTab("dashboard");
        setShowLogin(false);
        setMobileTab("home");
        showToast("info", "Session terminated. Please authenticate to gain dashboard access.");
      }
    });
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail) {
      showToast("error", "Email is required");
      return;
    }

    try {
      const res = await fetchApi("/api/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email: forgotEmail }),
      });
      setForgotResult(res.message);
      showToast("success", "Password reset request processed");
    } catch (err: any) {
      showToast("error", err.message || "Credential recovery failed");
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!curPassword || !newPassword) {
      showToast("error", "Fill out both old and new credentials");
      return;
    }

    setChangePassLoading(true);
    try {
      await fetchApi("/api/auth/change-password", {
        method: "POST",
        body: JSON.stringify({ currentPassword: curPassword, newPassword }),
      });
      showToast("success", "Password updated successfully!");
      setShowChangePassModal(false);
      setCurPassword("");
      setNewPassword("");
    } catch (err: any) {
      showToast("error", err.message || "Failed updating password context");
    } finally {
      setChangePassLoading(false);
    }
  };

  const handleUpdateProfile = async (updates: { name?: string; phone?: string; avatarUrl?: string; licenseUrl?: string }) => {
    setProfileSaving(true);
    try {
      const data = await fetchApi("/api/auth/profile", {
        method: "PATCH",
        body: JSON.stringify(updates)
      });
      
      const updatedAuth = {
        ...auth,
        user: data.user,
        driverProfile: data.driverProfile
      };
      setAuth(updatedAuth);
      localStorage.setItem("drv_ops_auth", JSON.stringify(updatedAuth));
      showToast("success", "Profile updated successfully!");
    } catch (err: any) {
      showToast("error", err.message || "Failed updating profile details");
    } finally {
      setProfileSaving(false);
    }
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    try {
      showToast("info", "Uploading avatar image...");
      const response = await fetch("/api/upload", {
        method: "POST",
        headers: {
          ...(auth.token ? { "Authorization": `Bearer ${auth.token}` } : {})
        },
        body: formData
      });

      if (!response.ok) {
        throw new Error("Failed to upload image");
      }

      const data = await response.json();
      await handleUpdateProfile({ avatarUrl: data.url });
    } catch (err: any) {
      showToast("error", err.message || "Avatar upload failed");
    }
  };

  const handleLicenseChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    try {
      showToast("info", "Uploading license file...");
      const response = await fetch("/api/upload", {
        method: "POST",
        headers: {
          ...(auth.token ? { "Authorization": `Bearer ${auth.token}` } : {})
        },
        body: formData
      });

      if (!response.ok) {
        throw new Error("Failed to upload license document");
      }

      const data = await response.json();
      await handleUpdateProfile({ licenseUrl: data.url });
    } catch (err: any) {
      showToast("error", err.message || "License upload failed");
    }
  };

  const renderProfilePage = () => {
    const user = auth.user;
    const isDriver = user?.role === "Driver";
    const avatar = isDriver ? auth.driverProfile?.avatarUrl : user?.avatarUrl;
    const license = isDriver ? auth.driverProfile?.licenseUrl : null;
    const initials = user?.name ? user.name.split(" ").map(n => n[0]).join("").toUpperCase().slice(0, 2) : "US";
    const profileStats = [
      { label: "Role", value: user?.role || "Unknown" },
      { label: isDriver ? "Driver Code" : "Tenant", value: isDriver ? (auth.driverProfile?.driverCode || "Not set") : (user?.tenantId || "tenant_default") },
      { label: "Phone", value: user?.phone || "Not set" },
      { label: isDriver ? "Vehicle" : "Status", value: isDriver ? (auth.driverProfile?.vehicleNumber || "Unassigned") : (user?.isActive ? "Active" : "Inactive") },
    ];

    return (
      <div className="space-y-6 pb-10 text-black dark:text-neutral-50">
        <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-neutral-900 dark:text-neutral-50 font-mono uppercase">Profile</h2>
            <p className="text-neutral-500 dark:text-neutral-400 text-sm mt-0.5">Manage account details, security, preferences, and app behavior.</p>
          </div>
          <div className="inline-flex items-center gap-2 self-start rounded-full border border-neutral-200 dark:border-neutral-800 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-neutral-500 dark:text-neutral-400">
            <span className={`h-2 w-2 rounded-full ${isOnline ? "bg-green-500" : "bg-amber-500"}`}></span>
            {isOnline ? "Online" : "Offline"}
          </div>
        </div>

        <div className="adex-profile-grid">
          <section className="adex-profile-main space-y-4">
            <div className="adex-panel rounded-[24px] p-5 md:p-7 text-black dark:text-neutral-50">
              <div className="flex flex-col gap-5 md:flex-row md:items-center">
                <div className="relative group flex-shrink-0">
                  <div className="w-20 h-20 rounded-[24px] border border-neutral-200 dark:border-neutral-800 overflow-hidden bg-neutral-100 dark:bg-neutral-900 flex items-center justify-center">
                    {avatar ? (
                      <img src={avatar} className="w-full h-full object-cover" alt="Avatar" />
                    ) : (
                      <span className="text-2xl font-bold text-neutral-800 dark:text-neutral-200">{initials}</span>
                    )}
                  </div>
                  <label 
                    className="absolute inset-0 bg-black/65 text-white rounded-[24px] flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer text-[10px] font-bold uppercase tracking-wider"
                  >
                    <Camera className="w-4 h-4 mb-1" />
                    Update
                    <input type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" />
                  </label>
                </div>

                <div className="flex-1 min-w-0 space-y-3">
                  <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-xl font-bold text-neutral-950 dark:text-neutral-50 truncate leading-none">{user?.name}</h3>
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.18em] border border-neutral-200 bg-white !text-black dark:border-neutral-700 dark:bg-black dark:!text-white">
                          {user?.role}
                        </span>
                      </div>
                      <p className="text-sm text-neutral-500 dark:text-neutral-400 truncate font-mono mt-2">{user?.email}</p>
                      <p className="text-[11px] text-neutral-500 dark:text-neutral-400 uppercase tracking-[0.24em] mt-1">
                        ADEXNG Operations Account
                      </p>
                    </div>

                    <div className="flex gap-2">
                      <button onClick={() => setShowEditProfileModal(true)} className="adex-btn-secondary text-xs">Edit Profile</button>
                      <button onClick={() => setShowChangePassModal(true)} className="adex-btn-primary text-xs">Change Password</button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                    {profileStats.map((stat) => (
                      <div key={stat.label} className="rounded-2xl border border-neutral-200 dark:border-neutral-800 p-3">
                        <span className="block text-[10px] font-bold uppercase tracking-[0.18em] text-black dark:text-neutral-500">{stat.label}</span>
                        <span className="mt-2 block text-sm font-semibold !text-black dark:!text-neutral-100 break-words">{stat.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="adex-panel rounded-[24px] p-5 md:p-6 space-y-4 text-black dark:text-neutral-50">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-neutral-950 dark:text-neutral-50">Account Details</h3>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">Identity, contact information, and verification assets.</p>
                </div>
                <button onClick={() => setShowEditProfileModal(true)} className="adex-btn-secondary text-xs">Manage</button>
              </div>

              <div className="grid gap-3 md:grid-cols-2">
                <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 p-4">
                  <span className="block text-[10px] font-bold uppercase tracking-[0.18em] text-black dark:text-neutral-500">Full Name</span>
                  <span className="mt-2 block text-sm font-semibold !text-black dark:!text-neutral-50">{user?.name || "Not set"}</span>
                </div>
                <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 p-4">
                  <span className="block text-[10px] font-bold uppercase tracking-[0.18em] text-black dark:text-neutral-500">Phone</span>
                  <span className="mt-2 block text-sm font-semibold !text-black dark:!text-neutral-50">{user?.phone || "Not set"}</span>
                </div>
                <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 p-4 md:col-span-2">
                  <span className="block text-[10px] font-bold uppercase tracking-[0.18em] text-black dark:text-neutral-500">Email Address</span>
                  <span className="mt-2 block text-sm font-semibold !text-black dark:!text-neutral-50 break-all">{user?.email || "Not set"}</span>
                </div>
                {isDriver && (
                  <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 p-4 md:col-span-2">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <span className="block text-[10px] font-bold uppercase tracking-[0.18em] text-black dark:text-neutral-500">Driver License</span>
                        <span className="mt-2 block text-sm font-semibold !text-black dark:!text-neutral-50">
                          {license ? "File uploaded" : "No file uploaded"}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <input
                          type="file"
                          id="modalLicenseUpload"
                          accept="image/*,application/pdf"
                          onChange={handleLicenseChange}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => document.getElementById("modalLicenseUpload")?.click()}
                          className="adex-btn-secondary text-xs"
                        >
                          {license ? "Replace File" : "Upload File"}
                        </button>
                        {license && (
                          <button type="button" onClick={() => window.open(license)} className="adex-btn-primary text-xs">
                            Open File
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>

          <aside className="adex-profile-side space-y-4">
            <div className="adex-panel rounded-[24px] p-5 space-y-4 text-black dark:text-neutral-50">
              <div>
                <h3 className="text-base font-bold text-neutral-950 dark:text-neutral-50">Preferences</h3>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">Appearance, language, notifications, and security.</p>
              </div>

              <div className="space-y-2">
                <button 
                  onClick={() => setShowNotificationModal(true)}
                  className="w-full flex items-center justify-between rounded-2xl border border-neutral-200 dark:border-neutral-800 px-4 py-3 text-left text-sm text-neutral-900 dark:text-neutral-100 transition-colors hover:border-neutral-300 dark:hover:border-neutral-700 cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <Bell className="w-4 h-4" />
                    <span className="font-semibold">Notification Preferences</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-neutral-400" />
                </button>

                <button 
                  onClick={() => setShowLanguageModal(true)}
                  className="w-full flex items-center justify-between rounded-2xl border border-neutral-200 dark:border-neutral-800 px-4 py-3 text-left text-sm text-neutral-900 dark:text-neutral-100 transition-colors hover:border-neutral-300 dark:hover:border-neutral-700 cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <Globe className="w-4 h-4" />
                    <span className="font-semibold">Language: {language}</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-neutral-400" />
                </button>

                <button 
                  onClick={() => setShowSecurityModal(true)}
                  className="w-full flex items-center justify-between rounded-2xl border border-neutral-200 dark:border-neutral-800 px-4 py-3 text-left text-sm text-neutral-900 dark:text-neutral-100 transition-colors hover:border-neutral-300 dark:hover:border-neutral-700 cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <ShieldCheck className="w-4 h-4" />
                    <span className="font-semibold">Security Console</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-neutral-400" />
                </button>
              </div>

              <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 p-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    {isDarkMode ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
                    <div>
                      <h4 className="text-sm font-semibold text-neutral-950 dark:text-neutral-50">Theme</h4>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">{isDarkMode ? "Dark mode enabled" : "Light mode enabled"}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsDarkMode(!isDarkMode)}
                    className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      isDarkMode ? "bg-black" : "bg-neutral-300 dark:bg-neutral-700"
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                        isDarkMode ? "translate-x-5" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>
              </div>
            </div>

            <div className="adex-panel rounded-[24px] p-5 space-y-4 text-black dark:text-neutral-50">
              <div>
                <h3 className="text-base font-bold text-neutral-950 dark:text-neutral-50">Support</h3>
                <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">Access operational help, escalation, and documentation.</p>
              </div>
              <button onClick={() => setShowSupportModal(true)} className="adex-btn-secondary w-full text-xs">Open Support Details</button>
              <button
                onClick={() => setShowLogoutConfirm(true)}
                className="w-full rounded-2xl border border-neutral-300 dark:border-neutral-700 py-3 text-xs font-bold uppercase tracking-[0.18em] text-neutral-950 dark:text-neutral-50 cursor-pointer transition-colors hover:border-neutral-950 dark:hover:border-neutral-50"
              >
                Logout
              </button>
            </div>
          </aside>
        </div>

        {showEditProfileModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
            <div className="adex-panel rounded-[24px] p-5 max-w-md w-full space-y-4 text-black dark:text-neutral-100">
              <div className="flex justify-between items-center pb-2 border-b border-neutral-200 dark:border-neutral-800">
                <h3 className="text-sm font-bold font-mono uppercase tracking-wider">Edit Profile Details</h3>
                <button onClick={() => setShowEditProfileModal(false)} className="p-1 hover:bg-neutral-100 dark:hover:bg-neutral-900 rounded cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form 
                onSubmit={async (e) => {
                  e.preventDefault();
                  await handleUpdateProfile({ name: profileName, phone: profilePhone });
                  setShowEditProfileModal(false);
                }} 
                className="space-y-4"
              >
                <div>
                  <label className="adex-label">Full Name</label>
                  <input 
                    type="text" 
                    required 
                    value={profileName} 
                    onChange={(e) => setProfileName(e.target.value)} 
                    className="adex-input text-sm" 
                  />
                </div>
                <div>
                  <label className="adex-label">Phone Number</label>
                  <input 
                    type="tel" 
                    required 
                    value={profilePhone} 
                    onChange={(e) => setProfilePhone(e.target.value)} 
                    className="adex-input text-sm" 
                  />
                </div>
                <div className="flex justify-end gap-2 pt-3 border-t border-neutral-200 dark:border-neutral-800">
                  <button type="button" onClick={() => setShowEditProfileModal(false)} className="adex-btn-secondary py-2 px-3.5 text-xs">Cancel</button>
                  <button type="submit" disabled={profileSaving} className="adex-btn-primary py-2 px-4 text-xs font-semibold">{profileSaving ? "Saving..." : "Save Details"}</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* 1. PROFILE HEADER CARD */}
        <div className="hidden">
          <div className="relative group flex-shrink-0">
            <div className="w-16 h-16 rounded-full border border-neutral-250 overflow-hidden bg-neutral-100 flex items-center justify-center">
              {avatar ? (
                <img src={avatar} className="w-full h-full object-cover" alt="Avatar" />
              ) : (
                <span className="text-lg font-bold text-neutral-800">{initials}</span>
              )}
            </div>
          </div>
        </div>

        {/* OVERLAY MODAL: CHANGE PASSWORD */}
        {showChangePassModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
            <div className="adex-panel rounded-[24px] p-5 max-w-md w-full space-y-4 text-black dark:text-neutral-100">
              <div className="flex justify-between items-center pb-2 border-b border-neutral-200 dark:border-neutral-800">
                <h3 className="text-sm font-bold font-mono uppercase tracking-wider">Change Password</h3>
                <button onClick={() => setShowChangePassModal(false)} className="p-1 hover:bg-neutral-100 dark:hover:bg-neutral-900 rounded cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleChangePassword} className="space-y-4">
                <div>
                  <label className="adex-label">Current Password</label>
                  <input 
                    type="password" 
                    placeholder="••••••••" 
                    required 
                    value={curPassword} 
                    onChange={(e) => setCurPassword(e.target.value)} 
                    className="adex-input text-sm" 
                  />
                </div>
                <div>
                  <label className="adex-label">New Password</label>
                  <input 
                    type="password" 
                    placeholder="••••••••" 
                    required 
                    value={newPassword} 
                    onChange={(e) => setNewPassword(e.target.value)} 
                    className="adex-input text-sm" 
                  />
                </div>
                <div className="flex justify-end gap-2 pt-3 border-t border-neutral-200 dark:border-neutral-800">
                  <button type="button" onClick={() => setShowChangePassModal(false)} className="adex-btn-secondary py-2 px-3.5 text-xs">Cancel</button>
                  <button type="submit" disabled={changePassLoading} className="adex-btn-primary py-2 px-4 text-xs font-semibold">{changePassLoading ? "Updating..." : "Update Password"}</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* OVERLAY MODAL: NOTIFICATIONS */}
        {showNotificationModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
            <div className="adex-panel rounded-[24px] p-5 max-w-md w-full space-y-4 text-black dark:text-neutral-100">
              <div className="flex justify-between items-center pb-2 border-b border-neutral-200 dark:border-neutral-800">
                <h3 className="text-sm font-bold font-mono uppercase tracking-wider">Notification Preferences</h3>
                <button onClick={() => setShowNotificationModal(false)} className="p-1 hover:bg-neutral-100 dark:hover:bg-neutral-900 rounded cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-bold">Push Notifications</h4>
                    <p className="text-[10px] text-neutral-600 dark:text-neutral-400">Alerts on shift approvals and schedules</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setPushNotifications(!pushNotifications)}
                    className={`relative inline-flex h-5 w-9 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      pushNotifications ? "bg-black" : "bg-neutral-200"
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                        pushNotifications ? "translate-x-4" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-bold">Email Notifications</h4>
                    <p className="text-[10px] text-neutral-600 dark:text-neutral-400">Weekly shift statement summaries</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEmailNotifications(!emailNotifications)}
                    className={`relative inline-flex h-5 w-9 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      emailNotifications ? "bg-black" : "bg-neutral-200"
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                        emailNotifications ? "translate-x-4" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-neutral-200 dark:border-neutral-800">
                <button type="button" onClick={() => setShowNotificationModal(false)} className="adex-btn-primary py-2 px-4 text-xs font-semibold">Done</button>
              </div>
            </div>
          </div>
        )}

        {/* OVERLAY MODAL: LANGUAGE */}
        {showLanguageModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
            <div className="adex-panel rounded-[24px] p-5 max-w-sm w-full space-y-4 text-black dark:text-neutral-100">
              <div className="flex justify-between items-center pb-2 border-b border-neutral-200 dark:border-neutral-800">
                <h3 className="text-sm font-bold font-mono uppercase tracking-wider">Select Language</h3>
                <button onClick={() => setShowLanguageModal(false)} className="p-1 hover:bg-neutral-100 dark:hover:bg-neutral-900 rounded cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-2">
                {["English", "Español", "Français"].map((lang) => (
                  <button
                    key={lang}
                    onClick={() => {
                      setLanguage(lang);
                      setShowLanguageModal(false);
                      showToast("success", `Language set to ${lang}`);
                    }}
                    className={`w-full p-2.5 rounded-lg border text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors ${
                      language === lang 
                        ? "border-black dark:border-white bg-neutral-50 dark:bg-neutral-900 font-bold" 
                        : "border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-900"
                    }`}
                  >
                    <span>{lang}</span>
                    {language === lang && <Check className="w-4 h-4" />}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* OVERLAY MODAL: SECURITY (2FA) */}
        {showSecurityModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
            <div className="adex-panel rounded-[24px] p-5 max-w-md w-full space-y-4 text-black dark:text-neutral-100">
              <div className="flex justify-between items-center pb-2 border-b border-neutral-200 dark:border-neutral-800">
                <h3 className="text-sm font-bold font-mono uppercase tracking-wider">Security Console</h3>
                <button onClick={() => setShowSecurityModal(false)} className="p-1 hover:bg-neutral-100 dark:hover:bg-neutral-900 rounded cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-bold">Two-Factor Authentication</h4>
                    <p className="text-[10px] text-neutral-600 dark:text-neutral-400">Secure sign-in verification via phone key</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setTwoFactorAuth(!twoFactorAuth);
                      showToast("info", twoFactorAuth ? "Two-Factor Auth disabled" : "Two-Factor Auth activated successfully!");
                    }}
                    className={`relative inline-flex h-5 w-9 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      twoFactorAuth ? "bg-black" : "bg-neutral-200"
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                        twoFactorAuth ? "translate-x-4" : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>
              </div>
              <div className="flex justify-end pt-2 border-t border-neutral-200 dark:border-neutral-800">
                <button type="button" onClick={() => setShowSecurityModal(false)} className="adex-btn-primary py-2 px-4 text-xs font-semibold">Done</button>
              </div>
            </div>
          </div>
        )}

        {/* OVERLAY MODAL: SUPPORT */}
        {showSupportModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
            <div className="adex-panel rounded-[24px] p-5 max-w-sm w-full space-y-4 text-black dark:text-neutral-100">
              <div className="flex justify-between items-center pb-2 border-b border-neutral-200 dark:border-neutral-800">
                <h3 className="text-sm font-bold font-mono uppercase tracking-wider">Support Details</h3>
                <button onClick={() => setShowSupportModal(false)} className="p-1 hover:bg-neutral-100 dark:hover:bg-neutral-900 rounded cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-3 text-xs leading-normal">
                <p className="text-neutral-700 dark:text-neutral-300">Need help with your daily statements, GPS connection, or profile updates?</p>
                <div className="bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-3 rounded-lg font-mono space-y-1 text-[11px]">
                  <div>Email: <span className="font-bold">support@adexng.com</span></div>
                  <div>Phone: <span className="font-bold">+234 1 800 ADEXNG</span></div>
                </div>
              </div>
              <div className="flex justify-end pt-2 border-t border-neutral-200 dark:border-neutral-800">
                <button type="button" onClick={() => setShowSupportModal(false)} className="adex-btn-primary py-2 px-4 text-xs font-semibold">Close</button>
              </div>
            </div>
          </div>
        )}

        {/* LOGOUT CONFIRMATION DIALOG */}
        {showLogoutConfirm && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
            <div className="adex-panel rounded-[24px] p-5 max-w-xs w-full space-y-4 text-center text-black dark:text-neutral-100">
              <h3 className="text-xs font-bold uppercase tracking-widest block font-mono">End Session</h3>
              <p className="text-xs text-neutral-700 dark:text-neutral-300 leading-relaxed">Are you sure you want to exit your active session?</p>
              <div className="flex gap-2 justify-center pt-2">
                <button
                  onClick={() => setShowLogoutConfirm(false)}
                  className="adex-btn-secondary py-2 px-3 text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    setShowLogoutConfirm(false);
                    handleLogout();
                  }}
                  className="bg-red-600 hover:bg-red-700 text-white rounded-lg py-2 px-4 text-xs font-bold cursor-pointer"
                >
                  Yes, Logout
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  // Drivers CRUD
  const handleCreateDriver = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDriverEmail || !newDriverName || !newDriverPhone || !newDriverVehicle || !newDriverCode) {
      showToast("error", "Fill all required driver registration fields");
      return;
    }

    setCreateDriverLoading(true);
    try {
      await fetchApi("/api/drivers", {
        method: "POST",
        body: JSON.stringify({
          email: newDriverEmail,
          fullName: newDriverName,
          phone: newDriverPhone,
          vehicleNumber: newDriverVehicle,
          driverCode: newDriverCode,
        }),
      });

      showToast("success", `Driver registration complete for ${newDriverName}`);
      setShowAddDriverModal(false);
      setNewDriverEmail("");
      setNewDriverName("");
      setNewDriverPhone("");
      setNewDriverVehicle("");
      setNewDriverCode("");
      
      loadDrivers();
      loadRoleDashboard();
    } catch (err: any) {
      showToast("error", err.message || "Failed driver registration");
    } finally {
      setCreateDriverLoading(false);
    }
  };

  const handleUpdateDriver = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDriver) return;

    try {
      await fetchApi(`/api/drivers/${editingDriver._id}`, {
        method: "PATCH",
        body: JSON.stringify({
          fullName: editDriverName,
          phone: editDriverPhone,
          vehicleNumber: editDriverVehicle,
          isActive: editDriverActive,
        }),
      });

      showToast("success", `Driver details updated successfully`);
      setEditingDriver(null);
      loadDrivers();
    } catch (err: any) {
      showToast("error", err.message);
    }
  };

  const handleDeactivateDriver = async (driverId: string) => {
    setConfirmModal({
      isOpen: true,
      title: "Deactivate Driver",
      message: "Are you sure you want to deactivate and disable this driver profile? They will not be able to access their app.",
      confirmText: "Yes, Deactivate",
      cancelText: "Cancel",
      isDestructive: true,
      onConfirm: async () => {
        try {
          await fetchApi(`/api/drivers/${driverId}`, { method: "DELETE" });
          showToast("warn", "Driver account deactivated successfully");
          loadDrivers();
          loadRoleDashboard();
        } catch (err: any) {
          showToast("error", err.message);
        }
      }
    });
  };

  // Vehicles CRUD
  const handleCreateVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVehicleNumber || !newVehicleModel || !newVehicleType) {
      showToast("error", "Please fill in plate number, model, and type");
      return;
    }
    setCreateVehicleLoading(true);
    try {
      await fetchApi("/api/vehicles", {
        method: "POST",
        body: JSON.stringify({
          vehicleNumber: newVehicleNumber,
          vehicleType: newVehicleType,
          model: newVehicleModel,
          driverId: newVehicleDriverId,
        }),
      });
      showToast("success", `Vehicle ${newVehicleNumber} added to fleet ledger`);
      setShowAddVehicleModal(false);
      setNewVehicleNumber("");
      setNewVehicleModel("");
      setNewVehicleDriverId("");
      loadVehicles();
    } catch (err: any) {
      showToast("error", err.message || "Failed vehicle addition");
    } finally {
      setCreateVehicleLoading(false);
    }
  };

  const handleUpdateVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingVehicle) return;
    try {
      await fetchApi(`/api/vehicles/${editingVehicle._id}`, {
        method: "PATCH",
        body: JSON.stringify({
          vehicleNumber: editVehicleNumber,
          vehicleType: editVehicleType,
          model: editVehicleModel,
          driverId: editVehicleDriverId,
          isActive: editVehicleActive,
        }),
      });
      showToast("success", `Vehicle details updated successfully`);
      setEditingVehicle(null);
      loadVehicles();
    } catch (err: any) {
      showToast("error", err.message || "Failed updating vehicle");
    }
  };

  const handleDeactivateVehicle = async (vehicleId: string) => {
    setConfirmModal({
      isOpen: true,
      title: "Deactivate Vehicle",
      message: "Are you sure you want to deactivate and disable this vehicle in the fleet catalog?",
      confirmText: "Yes, Deactivate",
      cancelText: "Cancel",
      isDestructive: true,
      onConfirm: async () => {
        try {
          await fetchApi(`/api/vehicles/${vehicleId}`, { method: "DELETE" });
          showToast("warn", "Vehicle cataloged as inactive");
          loadVehicles();
        } catch (err: any) {
          showToast("error", err.message);
        }
      }
    });
  };

  // Currency Formatter
  const formatNaira = (val: number) => {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(val);
  };

  // CSV Export utility
  const handleExportCSV = () => {
    if (!reportData.driverPerformance || reportData.driverPerformance.length === 0) {
      showToast("warn", "No reports data found to export.");
      return;
    }

    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "Date,Driver Code,Driver Name,Plate Number,Uber Pay (NGN),Offline Pay (NGN),Expenses (NGN),Cash In Hand (NGN),Status\r\n";

    operations.forEach((op: any) => {
      const row = [
        op.date,
        op.driverCode || "N/A",
        op.driverName || "N/A",
        op.vehicleNumber || "N/A",
        op.income.uberPay,
        op.income.offlinePay,
        op.expenses.totalExpenses,
        op.cash.cashInHand,
        op.status
      ].join(",");
      csvContent += row + "\r\n";
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `ADEXNG_Fleet_Report_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast("success", "Operational summary CSV file generated and downloaded.");
  };

  const getStatusBadge = (status: SubmissionStatus | "Pending") => {
    switch (status) {
      case "Approved":
        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-green-50 text-green-700 border border-green-200">Approved</span>;
      case "Submitted":
        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">Submitted</span>;
      case "Reviewed":
        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-neutral-100 text-neutral-800 border border-neutral-200">Reviewed</span>;
      case "Rejected":
        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-red-50 text-red-700 border border-red-200">Rejected</span>;
      case "Draft":
        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-neutral-50 text-neutral-500 border border-neutral-200">Draft</span>;
      default:
        return <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">Pending</span>;
    }
  };

  // --- RENDER 1: PUBLIC ENTERPRISE LANDING PAGE OR LOGIN ---
  if (!auth.token) {
    if (showLogin) {
      return (
        <div className="min-h-screen bg-neutral-50 text-neutral-900 flex flex-col justify-center items-center p-6 relative">
          <div className="absolute top-6 left-6 flex items-center gap-2.5">
            <button
              onClick={() => setShowLogin(false)}
              className="adex-btn-secondary py-1.5 px-3 rounded-lg text-xs"
            >
              Back to Home
            </button>
          </div>

          <div className="w-full max-w-md bg-white border border-neutral-200 rounded-xl p-8 shadow-sm">
            <div className="text-center mb-6">
              <div className="inline-flex items-center justify-center p-3 bg-black rounded-lg mb-3">
                <Car className="w-6 h-6 text-white" />
              </div>
              <h2 className="text-2xl font-bold tracking-tight text-neutral-950 font-sans">
                ADEXNG Sign In
              </h2>
              <p className="text-neutral-500 text-xs mt-1">
                Access the transit fleet operation command console
              </p>
            </div>

            {!showForgotPassModal ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="adex-label">Corporate Email</label>
                  <input
                    type="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="e.g. admin@example.com"
                    className="adex-input"
                  />
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="adex-label">Access Password</label>
                    <button
                      type="button"
                      onClick={() => setShowForgotPassModal(true)}
                      className="text-xs font-medium text-neutral-600 hover:text-black hover:underline"
                    >
                      Forgot?
                    </button>
                  </div>
                  <input
                    type="password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    className="adex-input"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loginLoading}
                  className="w-full adex-btn-primary py-3 rounded-lg text-sm transition-all"
                >
                  {loginLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : "Authenticate Login"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleForgotPassword} className="space-y-4">
                <p className="text-xs text-neutral-500 leading-relaxed mb-2">
                  Enter your registered operational email. A password reset request will be generated for secure delivery.
                </p>

                {forgotResult && (
                  <div className="p-3 bg-neutral-50 border border-neutral-200 rounded-lg text-xs text-neutral-800 leading-relaxed">
                    {forgotResult}
                  </div>
                )}

                <div>
                  <label className="adex-label">Corporate Email</label>
                  <input
                    type="email"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="driver1@example.com"
                    className="adex-input"
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowForgotPassModal(false);
                      setForgotResult("");
                      setForgotEmail("");
                    }}
                    className="flex-1 adex-btn-secondary py-2.5 rounded-lg text-xs"
                  >
                    Go Back
                  </button>
                  <button
                    type="submit"
                    className="flex-1 adex-btn-primary py-2.5 rounded-lg text-xs"
                  >
                    Request Password
                  </button>
                </div>
              </form>
            )}

            {/* Development-only helper accounts */}
            <div className="mt-6 pt-5 border-t border-neutral-100">
              <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block mb-2 font-mono">Quick Fill</span>
              <div className="grid grid-cols-2 gap-2 text-[11px] text-neutral-600">
                <button
                  type="button"
                  onClick={() => {
                    setLoginEmail("admin@example.com");
                    setLoginPassword("");
                  }}
                  className="p-2.5 bg-neutral-50 hover:bg-neutral-100 rounded-lg border border-neutral-200 text-left transition-all"
                >
                  <span className="font-semibold text-neutral-900 block mb-0.5">Admin Email</span>
                  admin@example.com
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLoginEmail("driver1@example.com");
                    setLoginPassword("");
                  }}
                  className="p-2.5 bg-neutral-50 hover:bg-neutral-100 rounded-lg border border-neutral-200 text-left transition-all"
                >
                  <span className="font-semibold text-neutral-900 block mb-0.5">Driver Email</span>
                  driver1@example.com
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    // Default: Redesigned Beautiful Landing Page
    return (
      <div className="min-h-screen bg-white text-neutral-900 flex flex-col justify-between font-sans">
        {/* Landing Page Header */}
        <header className="max-w-7xl mx-auto w-full px-6 py-5 flex justify-between items-center border-b border-neutral-100">
          <div className="flex items-center gap-3">
            <img src="/adexng_logo.png" className="w-8 h-8 rounded" alt="ADEXNG Logo" />
            <span className="text-lg font-bold tracking-tight text-neutral-950 uppercase font-mono">ADEXNG</span>
          </div>
              <div className="flex items-center gap-4">
            <button
              onClick={() => setShowLogin(true)}
              className="adex-btn-primary py-2 px-4 rounded-lg text-sm"
            >
              Sign In
            </button>
          </div>
        </header>

        {/* Hero Section */}
        <main className="flex-1">
          <section className="max-w-7xl mx-auto px-6 py-20 lg:py-32 grid lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-6 text-left">
              <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-neutral-100 text-neutral-900 border border-neutral-200">
                ADEXNG TRANSIT PLATFORM
              </span>
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold tracking-tight text-neutral-950 leading-none">
                Manage Drivers, Trips, Cash Flow and Fleet Operations in One Place
              </h1>
              <p className="text-neutral-500 text-base md:text-lg leading-relaxed max-w-xl">
                ADEXNG helps transportation operators monitor drivers, track vehicle movement, manage daily earnings, and gain real-time operational visibility.
              </p>
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  onClick={() => setShowLogin(true)}
                  className="adex-btn-primary py-3.5 px-6 rounded-lg text-sm"
                >
                  Get Started
                </button>
                <button
                  onClick={() => setShowLogin(true)}
                  className="adex-btn-secondary py-3.5 px-6 rounded-lg text-sm"
                >
                  Open Sign In
                </button>
              </div>
            </div>

            {/* Mockup screen */}
            <div className="lg:col-span-5 bg-neutral-900 text-neutral-300 p-6 rounded-xl border border-neutral-800 shadow-xl space-y-4">
              <div className="flex justify-between items-center pb-3 border-b border-neutral-800">
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 bg-red-500 rounded-full"></span>
                  <span className="w-3 h-3 bg-yellow-500 rounded-full"></span>
                  <span className="w-3 h-3 bg-green-500 rounded-full"></span>
                </div>
                <span className="text-[10px] font-mono text-neutral-500">adexng.com/ops-manager</span>
              </div>
              <div className="space-y-3">
                <div className="p-3.5 bg-neutral-950 border border-neutral-800 rounded-lg">
                  <div className="flex justify-between text-xs text-neutral-500 mb-1">
                    <span>Active Fleet Tracking</span>
                    <span className="text-green-500 font-bold font-mono">LIVE</span>
                  </div>
                  <div className="text-xl font-bold font-mono text-white">12 Drivers Online</div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="p-3 bg-neutral-950 border border-neutral-800 rounded-lg text-xs">
                    <span className="text-neutral-500 block mb-0.5">Today's Earnings</span>
                    <span className="font-bold text-white font-mono">₦245,000</span>
                  </div>
                  <div className="p-3 bg-neutral-950 border border-neutral-800 rounded-lg text-xs">
                    <span className="text-neutral-500 block mb-0.5">Compliance Rate</span>
                    <span className="font-bold text-green-500 font-mono">94.8%</span>
                  </div>
                </div>
                {/* SVG mock map trace */}
                <div className="h-32 bg-neutral-950 border border-neutral-800 rounded-lg relative overflow-hidden flex items-center justify-center">
                  <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:16px_16px]"></div>
                  <svg className="w-full h-full px-4" viewBox="0 0 100 50">
                    <path d="M10 40 Q 30 10, 50 30 T 90 20" fill="none" stroke="#ffffff" strokeWidth="2" strokeDasharray="3, 3" />
                    <circle cx="10" cy="40" r="3" fill="#16a34a" />
                    <circle cx="90" cy="20" r="3" fill="#dc2626" />
                    <path d="M50 30 L55 20 L45 20 Z" fill="#2563eb" transform="rotate(25, 50, 30)" />
                  </svg>
                  <span className="absolute bottom-2 left-2 text-[9px] font-mono bg-neutral-900 border border-neutral-800 px-1.5 py-0.5 rounded text-neutral-400">Map GPS Trace Simulator</span>
                </div>
              </div>
            </div>
          </section>

          {/* Features Grid */}
          <section className="bg-neutral-50 border-t border-b border-neutral-100 py-20">
            <div className="max-w-7xl mx-auto px-6">
              <div className="text-center max-w-xl mx-auto mb-16 space-y-3">
                <h2 className="text-3xl font-bold tracking-tight text-neutral-950">
                  Comprehensive Fleet Operations Center
                </h2>
                <p className="text-neutral-500 text-sm">
                  Powerful modules engineered to control logistics, driver reports, and cash positions without complexity.
                </p>
              </div>

              <div className="grid md:grid-cols-3 gap-8">
                <div className="bg-white border border-neutral-200 p-6 rounded-xl space-y-3">
                  <div className="w-10 h-10 bg-neutral-100 rounded-lg flex items-center justify-center">
                    <MapPin className="w-5 h-5 text-black" />
                  </div>
                  <h3 className="text-lg font-semibold text-neutral-950">GPS Route Tracking</h3>
                  <p className="text-neutral-500 text-xs leading-relaxed">
                    Live telemetry tracking of active vehicles, route tracing logs, and replay tools mapped directly on real-time map grids.
                  </p>
                </div>
                <div className="bg-white border border-neutral-200 p-6 rounded-xl space-y-3">
                  <div className="w-10 h-10 bg-neutral-100 rounded-lg flex items-center justify-center">
                    <DollarSign className="w-5 h-5 text-black" />
                  </div>
                  <h3 className="text-lg font-semibold text-neutral-950">Cash Management</h3>
                  <p className="text-neutral-500 text-xs leading-relaxed">
                    Account for every Naira. Seamless daily earnings reporting, bank deposits verification, and previous balance calculations.
                  </p>
                </div>
                <div className="bg-white border border-neutral-200 p-6 rounded-xl space-y-3">
                  <div className="w-10 h-10 bg-neutral-100 rounded-lg flex items-center justify-center">
                    <FileText className="w-5 h-5 text-black" />
                  </div>
                  <h3 className="text-lg font-semibold text-neutral-950">Enterprise Reporting</h3>
                  <p className="text-neutral-500 text-xs leading-relaxed">
                    Export operations data cleanly, trace driver performance indices, and review automated compliance metrics instantly.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* CTA Section */}
          <section className="max-w-7xl mx-auto px-6 py-20 text-center space-y-6">
            <h2 className="text-3xl md:text-4xl font-bold text-neutral-950">
              Ready to scale your transit operations?
            </h2>
            <p className="text-neutral-500 text-sm max-w-md mx-auto">
              Equip your coordinators and drivers with ADEXNG today and gain complete control over your mobility business.
            </p>
            <div>
              <button
                onClick={() => setShowLogin(true)}
                className="adex-btn-primary py-3 px-8 rounded-lg text-sm"
              >
                Sign In to Console
              </button>
            </div>
          </section>
        </main>

        {/* Footer */}
        <footer className="border-t border-neutral-100 bg-neutral-50 py-8 text-center text-xs text-neutral-400">
          <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row justify-between items-center gap-4">
            <p>&copy; {new Date().getFullYear()} ADEXNG TRANSIT SERVICES LIMITED. All rights reserved.</p>
            <p className="text-[10px] text-neutral-450 uppercase font-mono">Lagos Single-Tenant Node</p>
          </div>
        </footer>
      </div>
    );
  }

  // --- RENDER 2: AUTHENTICATED SYSTEM PORTAL (Mobile vs Desktop Layouts) ---
  if (isMobile) {
    // -------------------------------------------------------------
    // MOBILE PWA NATIVE EXPERIENCE
    // -------------------------------------------------------------
    return (
      <div className="adex-app-shell adex-mobile-shell h-screen max-h-screen overflow-hidden flex flex-col justify-between font-sans">
        
        {/* Mobile Header Bar */}
        <header className="adex-mobile-header px-4 py-3 flex items-center justify-between sticky top-0 z-40">
          <div className="flex items-center gap-2">
            <img src="/adexng_logo.png" className="w-6 h-6 rounded" alt="ADEXNG Logo" />
            <span className="font-mono text-sm font-bold uppercase tracking-wider">ADEXNG</span>
          </div>

          <div className="flex items-center gap-3">
            {/* Sync status button indicator */}
            {pendingSyncList.length > 0 && (
              <button
                onClick={syncPendingDrafts}
                className="p-1 bg-amber-500 hover:bg-amber-400 rounded-full text-black relative flex items-center justify-center animate-pulse"
                title="Sync Pending Sheets"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span className="absolute -top-1.5 -right-1.5 bg-black text-white font-mono text-[8px] font-black rounded-full w-3.5 h-3.5 flex items-center justify-center border border-white">
                  {pendingSyncList.length}
                </span>
              </button>
            )}

            {!isOnline && (
              <span className="p-1 rounded-full text-amber-500 border border-neutral-200 dark:border-neutral-800" title="Offline Mode">
                <AlertCircle className="w-4 h-4" />
              </span>
            )}

            {auth.user?.role === "Driver" && (
              <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[9px] font-extrabold font-mono tracking-wider border ${
                gpsStatus === "Tracking" 
                  ? "text-green-500 border-green-500/30" 
                  : "text-red-500 border-red-500/30"
              }`}>
                <span className={`w-1 h-1 rounded-full ${gpsStatus === "Tracking" ? "bg-green-400 animate-pulse" : "bg-red-400"}`}></span>
                {gpsStatus === "Tracking" ? "GPS ACTIVE" : "GPS OFF"}
              </span>
            )}

            {/* Avatar shortcut */}
            <div
              onClick={() => setMobileTab("profile")}
              className="w-8 h-8 rounded-2xl border border-neutral-200 dark:border-neutral-800 flex items-center justify-center text-xs font-bold uppercase cursor-pointer"
            >
              {auth.user?.name.slice(0, 2)}
            </div>
          </div>
        </header>

        {/* Dynamic Mobile View Body */}
        <main className="adex-mobile-body flex-1 p-4 pb-24 overflow-y-auto">
          {/* OFFLINE STATUS HEADER BANNER */}
          {!isOnline && (
            <div className="mb-4 p-2.5 bg-amber-500 text-black rounded-lg text-[10px] font-bold flex items-center gap-1.5 shadow-sm leading-tight">
              <AlertCircle className="w-4 h-4 flex-shrink-0 animate-bounce" />
              Offline mode active. Draft inputs will save locally to queue and sync once online.
            </div>
          )}

          {/* MOBILE TAB: HOME (Driver/Admin Dashboard Command Center) */}
          {mobileTab === "home" && (
            <div className="space-y-5 animate-fade-in pb-8">
              <div className="adex-mobile-card flex justify-between items-start p-4 rounded-[24px]">
                <div>
                  <h3 className="text-base font-extrabold text-neutral-900 tracking-tight">Hello, {auth.user?.name}</h3>
                  <span className="text-[10px] font-mono text-neutral-400 font-semibold block mt-0.5">{getReadableTodayString()}</span>
                </div>
                <div className="text-right">
                  <span className="px-2.5 py-1 bg-black text-white rounded-2xl text-[9px] font-mono uppercase font-black tracking-wider shadow-sm">
                    {auth.user?.role === "Driver" ? auth.driverProfile?.driverCode || "DRV" : "ADMIN"}
                  </span>
                </div>
              </div>

              {auth.user?.role === "Driver" ? (
                <>
                  <div className="rounded-[28px] bg-black text-white p-5 space-y-4 shadow-sm">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-[10px] uppercase tracking-[0.24em] font-bold text-neutral-400">{driverHeroLabel}</div>
                        <div className="text-3xl font-black font-mono tracking-tight mt-2">{formatNaira(driverHeroValue)}</div>
                        <p className="text-xs text-neutral-300 mt-2 leading-relaxed">
                          {driverPendingApproval
                            ? "This figure is from your latest submitted report. Weekly and monthly rankings update after approval."
                            : "Official take-home is based on approved reports only."}
                        </p>
                      </div>
                      <div className="text-right">
                        <div className="text-[10px] text-neutral-500 uppercase tracking-[0.22em] font-bold">Status</div>
                        <div className="mt-2">{latestDriverSubmission ? getStatusBadge(latestDriverSubmission.status as SubmissionStatus) : getStatusBadge("Draft")}</div>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => { setMobileTab("dailyops"); setCurrentStep(1); }}
                        className="rounded-[20px] border border-white/15 bg-white text-black py-3 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Plus className="w-4 h-4" /> Submit Report
                      </button>
                      <button
                        onClick={() => setMobileTab("history")}
                        className="rounded-[20px] border border-white/15 py-3 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <History className="w-4 h-4" /> View History
                      </button>
                    </div>
                  </div>

                  {auth.user?.role === "Driver" && (
                    <div className="adex-mobile-card p-4 rounded-[24px] flex items-center justify-between min-h-[72px]">
                      <div className="flex flex-col gap-0.5">
                        <div className="text-[10px] text-neutral-500 dark:text-neutral-400 uppercase font-mono tracking-wider">Vehicle: {auth.driverProfile?.vehicleNumber || "LAG-888-AB"}</div>
                        <div className="flex items-center gap-1.5">
                          <span className={`w-2 h-2 rounded-full ${activeTrip ? "bg-green-500 animate-pulse" : "bg-neutral-400"}`}></span>
                          <span className="text-xs font-bold text-neutral-900 uppercase">
                            {activeTrip ? `Shift live • ${(activeTrip.totalDistance || 0).toFixed(2)} KM` : "Shift offline"}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {activeTrip && (
                          <button
                            onClick={activeTrip.status === "Active" ? handlePauseTrip : handleResumeTrip}
                            className="p-2.5 border border-neutral-200 dark:border-neutral-800 text-neutral-800 dark:text-neutral-100 rounded-2xl text-xs font-bold flex items-center justify-center min-h-[38px] cursor-pointer"
                          >
                            {activeTrip.status === "Active" ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                          </button>
                        )}
                        <button
                          type="button"
                          role="switch"
                          aria-checked={Boolean(activeTrip)}
                          aria-label={activeTrip ? "Turn shift off" : "Turn shift on"}
                          onClick={activeTrip ? handleCompleteTrip : handleStartTrip}
                          disabled={activeTrip ? completeTripLoading : startTripLoading}
                          className={`flex items-center gap-3 rounded-full border px-3 py-2 min-h-[42px] transition-all cursor-pointer ${
                            activeTrip
                              ? "border-black bg-black text-white"
                              : "border-neutral-200 bg-white text-neutral-900"
                          } ${(activeTrip ? completeTripLoading : startTripLoading) ? "opacity-70 cursor-wait" : ""}`}
                        >
                          <div className="text-[10px] font-bold uppercase tracking-[0.18em]">
                            {activeTrip ? "Shift On" : "Shift Off"}
                          </div>
                          <div
                            className={`relative h-6 w-11 rounded-full transition-colors ${
                              activeTrip ? "bg-white/30" : "bg-neutral-200"
                            }`}
                          >
                            <span
                              className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
                                activeTrip ? "translate-x-5" : "translate-x-0.5 bg-black"
                              } flex items-center justify-center`}
                            >
                              {(activeTrip ? completeTripLoading : startTripLoading) ? (
                                <RefreshCw className={`w-3 h-3 animate-spin ${activeTrip ? "text-black" : "text-white"}`} />
                              ) : null}
                            </span>
                          </div>
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="adex-mobile-card p-4 rounded-[24px] space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-[10px] font-bold text-neutral-400 uppercase tracking-[0.22em] font-mono">Weekly earnings progress</div>
                        <div className="text-sm font-extrabold text-neutral-950 mt-1">
                          {formatNaira(driverEarnings?.weekToDateEarnings || 0)}
                        </div>
                      </div>
                      <div className="text-right text-[10px] text-neutral-500 font-mono">
                        {driverEarnings?.weekStart} - {driverEarnings?.weekEnd}
                      </div>
                    </div>
                    <div className="grid grid-cols-7 gap-2">
                      {(driverEarnings?.weekProgress || []).map((point) => (
                        <div key={point.date} className="space-y-2">
                          <div className={`h-20 rounded-[18px] border px-2 py-3 flex flex-col justify-end ${point.isApproved ? "border-neutral-900" : "border-neutral-200"}`}>
                            <div className="text-[10px] font-black font-mono text-neutral-950 leading-tight">{point.earnings > 0 ? `${Math.round(point.earnings / 1000)}k` : "--"}</div>
                            <div className={`mt-2 h-2 rounded-full ${point.isApproved ? "bg-black" : "bg-neutral-200"}`}></div>
                          </div>
                          <div className="text-[9px] text-center font-bold uppercase tracking-wider text-neutral-400">{point.label.slice(0, 2)}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="adex-mobile-card p-4 rounded-[22px]">
                      <div className="text-[9px] text-neutral-450 font-bold uppercase tracking-wider">Month to date</div>
                      <div className="text-lg font-black font-mono tracking-tight text-neutral-950 mt-2">{formatNaira(driverEarnings?.monthToDateEarnings || 0)}</div>
                    </div>
                    <div className="adex-mobile-card p-4 rounded-[22px]">
                      <div className="text-[9px] text-neutral-450 font-bold uppercase tracking-wider">Current rank</div>
                      <div className="text-lg font-black font-mono tracking-tight text-neutral-950 mt-2">
                        {driverEarnings?.monthlyRank.rank ? `#${driverEarnings.monthlyRank.rank}` : "--"}
                      </div>
                      <div className="text-[10px] text-neutral-500 mt-1">
                        of {driverEarnings?.monthlyRank.totalDriversRanked || 0} drivers
                      </div>
                    </div>
                    <div className="adex-mobile-card p-4 rounded-[22px]">
                      <div className="text-[9px] text-neutral-450 font-bold uppercase tracking-wider">Best day this month</div>
                      <div className="text-lg font-black font-mono tracking-tight text-neutral-950 mt-2">
                        {formatNaira(driverEarnings?.monthlyBestDay?.earnings || 0)}
                      </div>
                      <div className="text-[10px] text-neutral-500 mt-1">
                        {driverEarnings?.monthlyBestDay ? formatLagosHumanDate(driverEarnings.monthlyBestDay.date) : "No approved day yet"}
                      </div>
                    </div>
                    <div className="adex-mobile-card p-4 rounded-[22px]">
                      <div className="text-[9px] text-neutral-450 font-bold uppercase tracking-wider">Top driver benchmark</div>
                      <div className="text-lg font-black font-mono tracking-tight text-neutral-950 mt-2">
                        {formatNaira(driverEarnings?.monthlyRank.topEarnings || 0)}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3 pt-2">
                    <h4 className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest font-mono">Recent statements</h4>
                    <div className="space-y-3">
                      {operations.slice(0, 3).map((op: any) => (
                        <div key={op._id} className="bg-white border border-neutral-100 p-4 rounded-xl shadow-xs space-y-3">
                          <div className="flex justify-between items-start">
                            <div>
                              <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-neutral-400">{formatLagosHumanDate(op.date)}</div>
                              <div className="text-2xl font-black font-mono tracking-tight text-neutral-950 mt-1">{formatNaira(op.earnings)}</div>
                            </div>
                            {getStatusBadge(op.status)}
                          </div>
                          <div className="grid grid-cols-2 gap-3 text-[11px] border-t border-neutral-100 pt-3">
                            <div><span className="block text-neutral-400 uppercase tracking-wider text-[9px] font-bold">Expenses</span><span className="font-mono text-neutral-700">{formatNaira(op.expenses.totalExpenses)}</span></div>
                            <div><span className="block text-neutral-400 uppercase tracking-wider text-[9px] font-bold">Cash pocket</span><span className="font-mono font-bold text-neutral-900">{formatNaira(op.cash.cashInHand)}</span></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="rounded-[28px] bg-black text-white p-5 space-y-4 shadow-sm">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-[10px] uppercase tracking-[0.24em] font-bold text-neutral-400">Operations command</div>
                        <div className="text-3xl font-black font-mono tracking-tight mt-2">{formatNaira(adminDashboard?.approvedEarnings.today || 0)}</div>
                        <p className="text-xs text-neutral-300 mt-2 leading-relaxed">
                          Approved earnings cleared today across the fleet. Queue health and live trip visibility sit underneath this command layer.
                        </p>
                      </div>
                      <div className="text-right">
                        <div className="text-[10px] text-neutral-500 uppercase tracking-[0.22em] font-bold">Queue</div>
                        <div className="mt-2 text-xl font-black font-mono">{adminDashboard?.approval.pendingApprovalCount || 0}</div>
                        <div className="text-[10px] text-neutral-400 mt-1">pending approval</div>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => setMobileTab("tracking")}
                        className="rounded-[20px] border border-white/15 bg-white text-black py-3 text-xs font-bold flex items-center justify-center gap-2"
                      >
                        <Map className="w-4 h-4" /> Open Trip Dashboard
                      </button>
                      <button
                        onClick={() => setMobileTab("dailyops")}
                        className="rounded-[20px] border border-white/15 py-3 text-xs font-bold flex items-center justify-center gap-2"
                      >
                        <ReceiptText className="w-4 h-4" /> Review Operations
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="adex-mobile-card p-4 rounded-[22px]">
                      <div className="text-[9px] text-neutral-450 font-bold uppercase tracking-wider">Approved week</div>
                      <div className="text-lg font-black font-mono tracking-tight text-neutral-950 mt-2">{formatNaira(adminDashboard?.approvedEarnings.week || 0)}</div>
                    </div>
                    <div className="adex-mobile-card p-4 rounded-[22px]">
                      <div className="text-[9px] text-neutral-450 font-bold uppercase tracking-wider">Approved month</div>
                      <div className="text-lg font-black font-mono tracking-tight text-neutral-950 mt-2">{formatNaira(adminDashboard?.approvedEarnings.month || 0)}</div>
                    </div>
                    <div className="adex-mobile-card p-4 rounded-[22px]">
                      <div className="text-[9px] text-neutral-450 font-bold uppercase tracking-wider">Compliance</div>
                      <div className="text-lg font-black font-mono tracking-tight text-neutral-950 mt-2">{adminDashboard?.approval.compliancePercentage || 0}%</div>
                    </div>
                    <div className="adex-mobile-card p-4 rounded-[22px]">
                      <div className="text-[9px] text-neutral-450 font-bold uppercase tracking-wider">Active trips</div>
                      <div className="text-lg font-black font-mono tracking-tight text-neutral-950 mt-2">{adminDashboard?.fleet.activeTrips || 0}</div>
                    </div>
                  </div>

                  <div className="adex-mobile-card p-4 rounded-[24px] space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest font-mono">Fleet pulse</h4>
                        <div className="text-sm font-extrabold text-neutral-950 mt-1">Live command posture</div>
                      </div>
                      <CircleDot className="w-4 h-4 text-neutral-400" />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-[20px] border border-neutral-200 p-4">
                        <div className="text-[9px] text-neutral-450 font-bold uppercase tracking-wider">Vehicles online</div>
                        <div className="text-lg font-black font-mono tracking-tight text-neutral-950 mt-2">{adminDashboard?.fleet.vehiclesOnline || 0}</div>
                      </div>
                      <div className="rounded-[20px] border border-neutral-200 p-4">
                        <div className="text-[9px] text-neutral-450 font-bold uppercase tracking-wider">Approved today</div>
                        <div className="text-lg font-black font-mono tracking-tight text-neutral-950 mt-2">{adminDashboard?.approval.approvedTodayCount || 0}</div>
                      </div>
                      <div className="rounded-[20px] border border-neutral-200 p-4">
                        <div className="text-[9px] text-neutral-450 font-bold uppercase tracking-wider">Submitted today</div>
                        <div className="text-lg font-black font-mono tracking-tight text-neutral-950 mt-2">{adminDashboard?.approval.submittedTodayCount || 0}</div>
                      </div>
                      <div className="rounded-[20px] border border-neutral-200 p-4">
                        <div className="text-[9px] text-neutral-450 font-bold uppercase tracking-wider">Completed trips</div>
                        <div className="text-lg font-black font-mono tracking-tight text-neutral-950 mt-2">{adminDashboard?.fleet.completedTrips || 0}</div>
                      </div>
                    </div>
                  </div>

                  <div className="adex-mobile-card p-4 rounded-[24px] space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest font-mono">Top earners this month</h4>
                      <Trophy className="w-4 h-4 text-neutral-400" />
                    </div>
                    {(adminDashboard?.topEarners || []).slice(0, 3).map((entry) => (
                      <div key={entry.driverId} className="flex items-center justify-between py-2 border-b last:border-b-0 border-neutral-100">
                        <div>
                          <div className="text-sm font-bold text-neutral-950">#{entry.rank} {entry.driverName}</div>
                          <div className="text-[10px] text-neutral-500 font-mono">{entry.vehicleNumber}</div>
                        </div>
                        <div className="text-sm font-black font-mono text-neutral-950">{formatNaira(entry.earnings)}</div>
                      </div>
                    ))}
                  </div>

                  <div className="adex-mobile-card p-4 rounded-[24px] space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest font-mono">Approval queue</h4>
                      <ShieldCheck className="w-4 h-4 text-neutral-400" />
                    </div>
                    {(operations.filter((op) => op.status === "Submitted" || op.status === "Reviewed").slice(0, 3)).map((op: any) => (
                      <button key={op._id} onClick={() => setReviewingOp(op)} className="w-full text-left border border-neutral-200 rounded-[20px] p-3 cursor-pointer bg-white">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="text-sm font-bold text-neutral-950">{op.driverName || "Driver"}</div>
                            <div className="text-[10px] text-neutral-500 mt-1 font-mono">{op.vehicleNumber || "No vehicle"}</div>
                          </div>
                          {getStatusBadge(op.status)}
                        </div>
                        <div className="mt-3 flex items-center justify-between text-[10px] text-neutral-500">
                          <span>{formatLagosHumanDate(op.date)}</span>
                          <span className="font-mono font-bold text-neutral-900">{formatNaira(op.earnings)}</span>
                        </div>
                      </button>
                    ))}
                  </div>

                  <div className="adex-mobile-card p-4 rounded-[24px] space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest font-mono">Recently approved</h4>
                      <CheckCircle2 className="w-4 h-4 text-neutral-400" />
                    </div>
                    {(adminDashboard?.recentApprovedOperations || []).slice(0, 3).map((op) => (
                      <div key={op._id} className="border border-neutral-200 rounded-[20px] p-3 bg-white">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="text-sm font-bold text-neutral-950">{op.driverName}</div>
                            <div className="text-[10px] text-neutral-500 font-mono mt-1">{formatLagosHumanDate(op.date)} • {op.vehicleNumber}</div>
                          </div>
                          <div className="text-right">
                            <div className="text-sm font-black font-mono text-neutral-950">{formatNaira(op.earnings)}</div>
                            <div className="text-[10px] text-neutral-400 mt-1">cash {formatNaira(op.cashInHand)}</div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {/* MOBILE TAB: DAILY OPERATIONS WIZARD */}
          {mobileTab === "dailyops" && (
            <div className="-mx-4 -mt-4 -mb-8 h-[calc(100vh-7.75rem)] animate-fade-in flex flex-col overflow-hidden">
              <div className="sticky top-0 z-20 adex-mobile-header px-4 pt-4 pb-3 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-[0.22em] font-mono block">
                      Daily Operations
                    </span>
                    <h3 className="text-lg font-extrabold text-neutral-950 tracking-tight mt-1">
                      {submittedSuccessOperation ? "Submission complete" : activeWizardStep.title}
                    </h3>
                    <p className="text-[11px] text-neutral-500 mt-1 leading-relaxed">
                      {submittedSuccessOperation
                        ? "Your report has been saved successfully. You can reload it for editing or reopen the submitted statement."
                        : activeWizardStep.description}
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      resetWizardForm();
                      setMobileTab("home");
                    }}
                    className="p-2 border border-neutral-200 rounded-2xl hover:bg-neutral-50 cursor-pointer"
                  >
                    <X className="w-4 h-4 text-neutral-500" />
                  </button>
                </div>

                {!submittedSuccessOperation && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-[0.18em] font-mono">
                      Step {currentStep} of {totalWizardSteps}
                    </span>
                    <span className="text-[10px] font-semibold text-neutral-500">
                      Swipe to move between cards
                    </span>
                  </div>
                  <div className="grid grid-cols-6 gap-2">
                    {wizardStepMeta.map((step) => (
                      <button
                        key={step.step}
                        type="button"
                        onClick={() => goToWizardStep(step.step)}
                        className={`rounded-full h-2.5 transition-all cursor-pointer ${
                          step.step === currentStep
                            ? "bg-black"
                            : step.step < currentStep
                            ? "bg-neutral-400"
                            : "bg-neutral-200"
                        }`}
                        aria-label={`Go to step ${step.step}`}
                      />
                    ))}
                  </div>
                </div>
                )}
              </div>

              {/* Hidden File Inputs for native mobile interaction */}
              <input
                type="file"
                accept="image/*"
                capture="environment"
                ref={cameraInputRef}
                onChange={(e) => handleFileChange(e, true)}
                className="hidden"
              />
              {submittedSuccessOperation ? (
                <div className="flex-1 px-4 pt-4 pb-24 overflow-hidden">
                  <div className="adex-mobile-card rounded-[30px] p-5 h-full flex flex-col overflow-hidden">
                    <div className="space-y-1">
                      <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-[0.2em] font-mono">
                        Success
                      </span>
                      <h4 className="text-xl font-extrabold text-neutral-950 tracking-tight">
                        Operations report submitted
                      </h4>
                      <p className="text-sm text-neutral-500">
                        The statement for {submittedSuccessOperation.date} has been stored. You can load it back into the form to make changes or reopen the statement view.
                      </p>
                    </div>

                    <div className="mt-5 flex-1 overflow-y-auto pr-1 space-y-4">
                      <div className="rounded-[28px] border border-neutral-200 bg-neutral-50 p-5 space-y-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-2xl bg-black text-white flex items-center justify-center">
                            <Check className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="text-sm font-bold text-neutral-950">Submission saved successfully</div>
                            <div className="text-[11px] text-neutral-500 mt-1">
                              Net earnings, cash position, receipts, and notes are attached to this report.
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="rounded-[24px] border border-neutral-200 p-4 space-y-3">
                        <div className="flex justify-between text-sm">
                          <span className="text-neutral-500">Net Earnings</span>
                          <span className="font-black font-mono text-neutral-950">{formatNaira(submittedSuccessOperation.earnings || 0)}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-neutral-500">Official Week-to-Date</span>
                          <span className="font-black font-mono text-neutral-950">{formatNaira(driverEarnings?.weekToDateEarnings || 0)}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-neutral-500">Official Month-to-Date</span>
                          <span className="font-black font-mono text-neutral-950">{formatNaira(driverEarnings?.monthToDateEarnings || 0)}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-neutral-500">Current Monthly Rank</span>
                          <span className="font-black font-mono text-neutral-950">
                            {driverEarnings?.monthlyRank.rank ? `#${driverEarnings.monthlyRank.rank}` : "--"}
                          </span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-neutral-500">Closing Cash</span>
                          <span className="font-black font-mono text-neutral-950">{formatNaira(submittedSuccessOperation.cash?.cashInHand || 0)}</span>
                        </div>
                      </div>

                      <div className="rounded-[24px] border border-neutral-200 bg-neutral-50 p-4 text-sm text-neutral-600 leading-relaxed">
                        {driverPendingApproval
                          ? "This report is waiting for approval. Weekly bonus base and monthly recognition totals will update when operations approves it."
                          : "This report is already reflected in your official weekly and monthly earnings standings."}
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => loadOperationIntoWizard(submittedSuccessOperation, 1)}
                          className="adex-btn-secondary min-h-[52px] rounded-2xl text-sm"
                        >
                          Edit Submitted
                        </button>
                        <button
                          type="button"
                          onClick={() => loadOperationIntoWizard(submittedSuccessOperation, 5)}
                          className="adex-btn-secondary min-h-[52px] rounded-2xl text-sm"
                        >
                          View Statement
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
              <div className="flex-1 px-4 pt-4 overflow-hidden">
                <div
                  className="h-full overflow-hidden"
                  onTouchStart={(e) => {
                    wizardTouchStartRef.current = e.changedTouches[0]?.clientX ?? null;
                  }}
                  onTouchEnd={(e) => {
                    const startX = wizardTouchStartRef.current;
                    const endX = e.changedTouches[0]?.clientX ?? null;
                    if (startX == null || endX == null) return;
                    const deltaX = endX - startX;
                    if (Math.abs(deltaX) < 55) return;
                    if (deltaX < 0) goToWizardStep(currentStep + 1);
                    else goToWizardStep(currentStep - 1);
                    wizardTouchStartRef.current = null;
                  }}
                >
                  <div
                    className="flex h-full transition-transform duration-300 ease-in-out"
                    style={{ transform: `translateX(-${(currentStep - 1) * 100}%)` }}
                  >
                    <section className="w-full shrink-0 h-full">
                      <div className="adex-mobile-card rounded-[30px] p-5 h-full flex flex-col overflow-hidden">
                        <div className="space-y-1">
                          <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-[0.2em] font-mono">
                            {wizardStepMeta[0].eyebrow}
                          </span>
                          <h4 className="text-xl font-extrabold text-neutral-950 tracking-tight">
                            Shift revenue capture
                          </h4>
                          <p className="text-sm text-neutral-500">
                            Start with the two biggest figures so the rest of the report stays grounded.
                          </p>
                        </div>
                        <div className="mt-5 flex-1 overflow-y-auto pr-1 space-y-4">
                          <div className="rounded-[24px] border border-neutral-200 p-4 space-y-3">
                            <label className="adex-label text-[10px] font-bold">Uber Online Pay (₦)</label>
                            <input
                              type="number"
                              inputMode="decimal"
                              placeholder="0"
                              value={uberPay}
                              onChange={(e) => setUberPay(e.target.value === "" ? "" : Number(e.target.value))}
                              className="adex-input h-14 text-base font-mono rounded-2xl border-neutral-200"
                            />
                          </div>
                          <div className="rounded-[24px] border border-neutral-200 p-4 space-y-3">
                            <label className="adex-label text-[10px] font-bold">Offline Trips Cash (₦)</label>
                            <input
                              type="number"
                              inputMode="decimal"
                              placeholder="0"
                              value={offlinePay}
                              onChange={(e) => setOfflinePay(e.target.value === "" ? "" : Number(e.target.value))}
                              className="adex-input h-14 text-base font-mono rounded-2xl border-neutral-200"
                            />
                          </div>
                        </div>
                      </div>
                    </section>

                    <section className="w-full shrink-0 h-full">
                      <div className="adex-mobile-card rounded-[30px] p-5 h-full flex flex-col overflow-hidden">
                        <div className="space-y-1">
                          <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-[0.2em] font-mono">
                            {wizardStepMeta[1].eyebrow}
                          </span>
                          <h4 className="text-xl font-extrabold text-neutral-950 tracking-tight">
                            Expense ledger
                          </h4>
                          <p className="text-sm text-neutral-500">
                            Keep both expense fields visible and large enough for fast capture on the road.
                          </p>
                        </div>
                        <div className="mt-5 flex-1 overflow-y-auto pr-1 space-y-4">
                          <div className="rounded-[24px] border border-neutral-200 p-4 space-y-3">
                            <label className="adex-label text-[10px] font-bold">Petrol / Fuel Cost (₦)</label>
                            <input
                              type="number"
                              inputMode="decimal"
                              placeholder="0"
                              value={fuel}
                              onChange={(e) => setFuel(e.target.value === "" ? "" : Number(e.target.value))}
                              className="adex-input h-14 text-base font-mono rounded-2xl border-neutral-200"
                            />
                          </div>
                          <div className="rounded-[24px] border border-neutral-200 p-4 space-y-3">
                            <label className="adex-label text-[10px] font-bold">Other / Misc Expenses (₦)</label>
                            <input
                              type="number"
                              inputMode="decimal"
                              placeholder="0"
                              value={otherExpenses}
                              onChange={(e) => setOtherExpenses(e.target.value === "" ? "" : Number(e.target.value))}
                              className="adex-input h-14 text-base font-mono rounded-2xl border-neutral-200"
                            />
                          </div>
                        </div>
                      </div>
                    </section>

                    <section className="w-full shrink-0 h-full">
                      <div className="adex-mobile-card rounded-[30px] p-5 h-full flex flex-col overflow-hidden">
                        <div className="space-y-1">
                          <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-[0.2em] font-mono">
                            {wizardStepMeta[2].eyebrow}
                          </span>
                          <h4 className="text-xl font-extrabold text-neutral-950 tracking-tight">
                            Cash position
                          </h4>
                          <p className="text-sm text-neutral-500">
                            Confirm the actual cash flow so the pocket balance remains trustworthy.
                          </p>
                        </div>
                        <div className="mt-5 flex-1 overflow-y-auto pr-1 space-y-4">
                          <div className="rounded-[24px] border border-neutral-200 p-4 space-y-3">
                            <label className="adex-label text-[10px] font-bold">Total Cash Collected (₦)</label>
                            <input
                              type="number"
                              inputMode="decimal"
                              placeholder="0"
                              value={cashCollected}
                              onChange={(e) => setCashCollected(e.target.value === "" ? "" : Number(e.target.value))}
                              className="adex-input h-14 text-base font-mono rounded-2xl border-neutral-200"
                            />
                          </div>
                          <div className="rounded-[24px] border border-neutral-200 p-4 space-y-3">
                            <label className="adex-label text-[10px] font-bold">Bank Deposit Made (₦)</label>
                            <input
                              type="number"
                              inputMode="decimal"
                              placeholder="0"
                              value={cashDeposit}
                              onChange={(e) => setCashDeposit(e.target.value === "" ? "" : Number(e.target.value))}
                              className="adex-input h-14 text-base font-mono rounded-2xl border-neutral-200"
                            />
                          </div>
                        </div>
                      </div>
                    </section>

                    <section className="w-full shrink-0 h-full">
                      <div className="adex-mobile-card rounded-[30px] p-5 h-full flex flex-col overflow-hidden">
                        <div className="space-y-1">
                          <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-[0.2em] font-mono">
                            {wizardStepMeta[3].eyebrow}
                          </span>
                          <h4 className="text-xl font-extrabold text-neutral-950 tracking-tight">
                            Receipt capture
                          </h4>
                          <p className="text-sm text-neutral-500">
                            Use the full panel to photograph receipts cleanly and attach the amount immediately.
                          </p>
                        </div>

                        <div className="mt-5 flex-1 overflow-y-auto pr-1 space-y-4">
                          {!activeReceiptPhoto ? (
                            <button
                              type="button"
                              onClick={() => cameraInputRef.current?.click()}
                              className="w-full rounded-[28px] border border-dashed border-neutral-300 p-6 bg-neutral-50 text-center space-y-3 cursor-pointer min-h-[220px] flex flex-col items-center justify-center"
                            >
                              <div className="w-14 h-14 rounded-full border border-neutral-200 bg-white flex items-center justify-center text-neutral-500">
                                <Camera className="w-6 h-6" />
                              </div>
                              <div>
                                <div className="text-sm font-bold text-neutral-900">Tap to capture receipt</div>
                                <div className="text-[11px] text-neutral-500 mt-1">Large camera target for quick mobile capture.</div>
                              </div>
                            </button>
                          ) : (
                            <div className="relative rounded-[28px] overflow-hidden border border-neutral-200 bg-white aspect-video max-h-[260px] flex items-center justify-center">
                              {activeReceiptPhoto.toLowerCase().endsWith(".pdf") || activeReceiptPhoto.includes("application/pdf") ? (
                                <div className="flex flex-col items-center justify-center text-neutral-600 space-y-2">
                                  <FileText className="w-10 h-10 text-red-500" />
                                  <span className="text-xs font-semibold">PDF document uploaded</span>
                                </div>
                              ) : (
                                <img src={activeReceiptPhoto} className="w-full h-full object-cover" alt="Receipt preview" />
                              )}
                              <div className="absolute bottom-3 right-3 flex gap-2">
                                <button
                                  type="button"
                                  onClick={() => cameraInputRef.current?.click()}
                                  className="bg-white hover:bg-neutral-50 text-neutral-800 p-2 rounded-2xl shadow-sm border border-neutral-200 flex items-center justify-center cursor-pointer"
                                  title="Replace Photo"
                                >
                                  <Camera className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setActiveReceiptPhoto(null)}
                                  className="bg-white hover:bg-red-50 text-red-600 p-2 rounded-2xl shadow-sm border border-neutral-200 flex items-center justify-center cursor-pointer"
                                  title="Remove Photo"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          )}

                          <div className="grid grid-cols-2 gap-3">
                            <div className="rounded-[24px] border border-neutral-200 p-4 space-y-3">
                              <label className="adex-label text-[10px] font-bold">Category</label>
                              <select
                                value={activeReceiptCategory}
                                onChange={(e) => setActiveReceiptCategory(e.target.value)}
                                className="adex-input h-12 text-sm rounded-2xl border-neutral-200"
                              >
                                <option value="Fuel">Fuel</option>
                                <option value="Maintenance">Maintenance</option>
                                <option value="Tolls">Tolls</option>
                                <option value="Misc">Misc</option>
                              </select>
                            </div>
                            <div className="rounded-[24px] border border-neutral-200 p-4 space-y-3">
                              <label className="adex-label text-[10px] font-bold">Amount (₦)</label>
                              <input
                                type="number"
                                inputMode="decimal"
                                placeholder="0"
                                value={activeReceiptAmount}
                                onChange={(e) => setActiveReceiptAmount(e.target.value === "" ? "" : Number(e.target.value))}
                                className="adex-input h-12 text-sm font-mono rounded-2xl border-neutral-200"
                              />
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={handleAddReceipt}
                            className="w-full adex-btn-primary min-h-[52px] rounded-2xl text-sm"
                          >
                            Add receipt to log
                          </button>

                          <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                            <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-[0.18em] block font-mono">
                              Logged Receipts ({receiptsList.length})
                            </span>
                            {receiptsList.length === 0 ? (
                              <div className="rounded-[22px] border border-neutral-200 bg-neutral-50 p-4 text-sm text-neutral-500">
                                No receipts added yet.
                              </div>
                            ) : (
                              receiptsList.map((r) => (
                                <div key={r.id} className="flex justify-between items-center p-3 bg-neutral-50 border border-neutral-200 rounded-[22px] text-sm font-mono">
                                  <div className="flex items-center gap-3 min-w-0">
                                    {r.photoUrl && (
                                      r.photoUrl.toLowerCase().endsWith(".pdf") || r.photoUrl.includes("application/pdf") ? (
                                        <div className="w-8 h-8 rounded-xl bg-white border border-neutral-200 flex items-center justify-center text-red-500 cursor-pointer" onClick={() => window.open(r.photoUrl)}>
                                          <FileText className="w-4 h-4" />
                                        </div>
                                      ) : (
                                        <img src={r.photoUrl} className="w-8 h-8 rounded-xl border border-neutral-200 cursor-pointer object-cover" onClick={() => window.open(r.photoUrl)} />
                                      )
                                    )}
                                    <span className="truncate">
                                      {r.category}: <b>{formatNaira(r.amount)}</b>
                                    </span>
                                  </div>
                                  <button type="button" onClick={() => handleRemoveReceipt(r.id)} className="text-neutral-400 hover:text-red-500 cursor-pointer">
                                    <X className="w-4 h-4" />
                                  </button>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      </div>
                    </section>

                    <section className="w-full shrink-0 h-full">
                      <div className="adex-mobile-card rounded-[30px] p-5 h-full flex flex-col overflow-hidden">
                        <div className="space-y-1">
                          <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-[0.2em] font-mono">
                            {wizardStepMeta[4].eyebrow}
                          </span>
                          <h4 className="text-xl font-extrabold text-neutral-950 tracking-tight">
                            Statement review
                          </h4>
                          <p className="text-sm text-neutral-500">
                            Review one compact summary before committing the full report.
                          </p>
                        </div>

                        <div className="mt-5 flex-1 overflow-y-auto pr-1">
                          <div className="rounded-[28px] bg-neutral-950 text-neutral-200 p-5 space-y-3 text-sm font-mono border border-neutral-800">
                            <div className="flex justify-between">
                              <span>Total Income</span>
                              <span>{formatNaira(previewIncome)}</span>
                            </div>
                            <div className="flex justify-between text-neutral-400">
                              <span>Expenses</span>
                              <span>-{formatNaira(previewExpenses)}</span>
                            </div>
                            <div className="flex justify-between font-bold text-white border-t border-neutral-800 pt-3">
                              <span>Net Earnings</span>
                              <span className={previewEarnings >= 0 ? "text-green-400" : "text-red-400"}>
                                {formatNaira(previewEarnings)}
                              </span>
                            </div>
                            <div className="flex justify-between text-neutral-400">
                              <span>Cash Collected</span>
                              <span>{formatNaira(previewCollected)}</span>
                            </div>
                            <div className="flex justify-between text-neutral-400">
                              <span>Bank Deposit</span>
                              <span>-{formatNaira(previewDeposit)}</span>
                            </div>
                            <div className="flex justify-between text-neutral-400">
                              <span>Brought Forward</span>
                              <span>+{formatNaira(cashBefore)}</span>
                            </div>
                            <div className="flex justify-between font-bold text-white border-t border-neutral-800 pt-3 text-base">
                              <span>Closing Cash Pocket</span>
                              <span>{formatNaira(previewCashInHand)}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </section>

                    <section className="w-full shrink-0 h-full">
                      <div className="adex-mobile-card rounded-[30px] p-5 h-full flex flex-col overflow-hidden">
                        <div className="space-y-1">
                          <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-[0.2em] font-mono">
                            {wizardStepMeta[5].eyebrow}
                          </span>
                          <h4 className="text-xl font-extrabold text-neutral-950 tracking-tight">
                            Final notes and dispatch
                          </h4>
                          <p className="text-sm text-neutral-500">
                            Add operational context that fleet coordinators may need during review.
                          </p>
                        </div>

                        <div className="mt-5 flex-1 overflow-y-auto pr-1">
                          <div className="rounded-[24px] border border-neutral-200 p-4 space-y-3">
                            <label className="adex-label text-[10px] font-bold">Operator Notes</label>
                            <textarea
                              rows={8}
                              placeholder="Write down any route delays, vehicle issues, or shift notes..."
                              value={opNotes}
                              onChange={(e) => setOpNotes(e.target.value)}
                              className="adex-input text-sm border-neutral-200 rounded-2xl p-3 min-h-[220px]"
                            />
                          </div>
                        </div>
                      </div>
                    </section>

                  </div>
                </div>
              </div>
              )}

              {!submittedSuccessOperation && (
              <div className="mt-auto px-4 py-3 border-t border-neutral-200 bg-white flex gap-2">
                {currentStep > 1 && (
                  <button
                    type="button"
                    onClick={() => goToWizardStep(currentStep - 1)}
                    className="flex-1 adex-btn-secondary py-3 text-xs flex items-center justify-center gap-1 min-h-[48px] rounded-2xl animate-fade-in"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Back
                  </button>
                )}
                {currentStep < totalWizardSteps ? (
                  <button
                    type="button"
                    onClick={() => goToWizardStep(currentStep + 1)}
                    className="flex-1 adex-btn-primary py-3 text-xs flex items-center justify-center gap-1 min-h-[48px] rounded-2xl animate-fade-in"
                  >
                    Continue
                    <ChevronRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleSaveOperation("Submitted")}
                    disabled={isSubmittingForm}
                    className="flex-1 bg-black text-white hover:bg-neutral-900 rounded-2xl font-semibold py-3 text-xs flex items-center justify-center gap-1 min-h-[48px] cursor-pointer"
                  >
                    {isSubmittingForm ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                    Submit Operations
                  </button>
                )}
              </div>
              )}
            </div>
          )}

          {/* MOBILE TAB: HISTORY */}
          {mobileTab === "history" && (
            <div className="space-y-4 animate-fade-in pb-8">
              <div>
                <h3 className="text-base font-extrabold text-neutral-900 tracking-tight">Operations History</h3>
                <p className="text-neutral-500 text-xs mt-0.5">View your previously submitted daily operational reports.</p>
              </div>

              <div className="space-y-3">
                {operations.map((op: any) => (
                  <div key={op._id} className="bg-white border border-neutral-200 p-4 rounded-xl shadow-xs space-y-3">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-[10px] text-neutral-450 uppercase font-mono tracking-wider">Date</span>
                      <span className="font-extrabold font-mono text-neutral-950">{op.date}</span>
                    </div>
                    <div className="grid grid-cols-2 gap-3 border-t border-b border-neutral-100 py-2.5 font-mono text-xs">
                      <div>
                        <span className="block text-[9px] text-neutral-450 font-sans uppercase">Earnings</span>
                        <span className="font-bold text-neutral-900 text-sm">{formatNaira(op.earnings)}</span>
                      </div>
                      <div>
                        <span className="block text-[9px] text-neutral-450 font-sans uppercase">Cash In Hand</span>
                        <span className="font-bold text-neutral-900 text-sm">{formatNaira(op.cash.cashInHand)}</span>
                      </div>
                    </div>
                    <div className="flex justify-between items-center pt-1">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[9px] text-neutral-450 uppercase font-mono tracking-wider">Status:</span>
                        {getStatusBadge(op.status)}
                      </div>
                      <button
                        onClick={() => setReviewingOp(op)}
                        className="text-[11px] font-bold text-neutral-900 hover:text-black bg-neutral-100 hover:bg-neutral-200 px-3 py-1.5 rounded-lg transition-all cursor-pointer min-h-[32px] flex items-center justify-center"
                      >
                        View Details
                      </button>
                    </div>
                  </div>
                ))}
                {operations.length === 0 && (
                  <div className="text-center py-12 bg-white border border-neutral-200 rounded-xl shadow-xs">
                    <p className="text-xs text-neutral-400">No operations history found.</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* MOBILE TAB: WALLET & CASH FLOW */}
          {mobileTab === "wallet" && (
            <div className="space-y-4 animate-fade-in">
              <div>
                <h3 className="text-lg font-bold text-neutral-900">Wallet & Cash Flow</h3>
                <p className="text-neutral-500 text-xs mt-0.5">Review your closing cash pocket and deposits</p>
              </div>

              {/* Cash positions card list */}
              <div className="bg-white border border-neutral-200 p-4 rounded-xl shadow-xs space-y-3 text-xs font-mono">
                <div className="flex justify-between items-center py-1.5 border-b border-neutral-50">
                  <span className="text-neutral-500 font-sans">Brought Forward Cash Balance:</span>
                  <span className="font-bold text-neutral-900">{formatNaira(cashBefore)}</span>
                </div>
                <div className="flex justify-between items-center py-1.5 border-b border-neutral-50">
                  <span className="text-neutral-500 font-sans">Latest Submitted Earnings:</span>
                  <span className="font-bold text-neutral-900">{formatNaira(driverEarnings?.todaySubmittedEarnings || latestDriverSubmission?.earnings || 0)}</span>
                </div>
                <div className="flex justify-between items-center py-1.5 border-b border-neutral-50 text-red-600">
                  <span className="font-sans">Approved Weekly Base:</span>
                  <span className="font-bold">{formatNaira(driverEarnings?.weeklyBonusEligibleBase || 0)}</span>
                </div>
                <div className="flex justify-between items-center py-2 border-t border-neutral-150 text-sm font-bold text-black pt-2">
                  <span className="font-sans">Closing Cash Pocket Balance:</span>
                  <span>{formatNaira(operations[0]?.cash?.cashInHand || 0)}</span>
                </div>
              </div>

              {/* Dynamic pending upload sync card queue */}
              {pendingSyncList.length > 0 && (
                <div className="bg-amber-500/10 border border-amber-500/20 p-4 rounded-xl space-y-3 animate-pulse">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-amber-800 uppercase tracking-wider block font-mono">Offline Pending Sync Log ({pendingSyncList.length})</span>
                    <button
                      onClick={syncPendingDrafts}
                      disabled={!isOnline}
                      className="bg-black text-white px-2.5 py-1 rounded text-[10px] font-bold disabled:opacity-40"
                    >
                      Sync Now
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {pendingSyncList.map((item) => (
                      <div key={item.id} className="text-[10px] font-mono text-amber-900 flex justify-between">
                        <span>Date: {item.date}</span>
                        <span>Pocket cash: {formatNaira(item.cashCollected - item.cashDeposit + cashBefore)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* MOBILE TAB: TRACKING */}
          {mobileTab === "tracking" && isAdmin && (
            <div className="space-y-4 animate-fade-in pb-8">
              <div>
                <h3 className="text-lg font-bold text-neutral-900">Trip Map Dashboard</h3>
                <p className="text-neutral-500 text-xs mt-0.5">Live fleet view and historical trip playback on Google Maps.</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setTrackingViewMode("live")}
                  className={`rounded-[20px] border py-3 text-xs font-bold ${trackingViewMode === "live" ? "bg-black text-white border-black" : "border-neutral-200 text-neutral-700"}`}
                >
                  Live View
                </button>
                <button
                  onClick={() => setTrackingViewMode("history")}
                  className={`rounded-[20px] border py-3 text-xs font-bold ${trackingViewMode === "history" ? "bg-black text-white border-black" : "border-neutral-200 text-neutral-700"}`}
                >
                  History View
                </button>
              </div>

              <div className="space-y-3">
                <select value={trackingDriverFilter} onChange={(e) => setTrackingDriverFilter(e.target.value)} className="adex-input text-xs">
                  <option value="">All Drivers</option>
                  {availDrivers.map((driver) => (
                    <option key={driver._id} value={driver._id}>{driver.fullName} ({driver.driverCode})</option>
                  ))}
                </select>
              </div>

              <GoogleTripMap
                apiKey={trackingMapApiKey}
                vehicles={filteredTrackingVehicles}
                selectedVehicle={selectedLiveVehicle}
                selectedTrip={selectedDashboardTrip}
                playbackIndex={trackingViewMode === "history" && isReplaying ? replayIndex : undefined}
                onMarkerClick={(vehicle) => {
                  setSelectedLiveVehicle(vehicle);
                  setTrackingViewMode("live");
                }}
              />

              <div className="adex-mobile-card p-4 rounded-[24px] space-y-3">
                <div className="flex items-center justify-between">
                  <div className="text-[10px] font-bold uppercase tracking-[0.22em] text-neutral-400 font-mono">
                    {trackingViewMode === "live" ? `Live vehicles (${filteredTrackingVehicles.length})` : `Trips (${filteredHistoryTrips.length})`}
                  </div>
                  {trackingViewMode === "history" && selectedDashboardTrip && selectedDashboardTrip.routePoints.length > 0 && (
                    <button
                      onClick={() => {
                        if (!isReplaying) setReplayIndex(0);
                        setIsReplaying((prev) => !prev);
                      }}
                      className="text-xs font-bold border border-neutral-200 rounded-full px-3 py-1.5"
                    >
                      {isReplaying ? "Pause" : "Replay"}
                    </button>
                  )}
                </div>
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {trackingViewMode === "live"
                    ? filteredTrackingVehicles.map((vehicle) => (
                        <button
                          key={vehicle.driverId}
                          onClick={() => setSelectedLiveVehicle(vehicle)}
                          className={`w-full border rounded-[18px] p-3 text-left ${selectedLiveVehicle?.driverId === vehicle.driverId ? "border-black bg-black text-white" : "border-neutral-200 bg-white text-neutral-900"}`}
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <div className="font-bold">{vehicle.driverName}</div>
                              <div className="text-[10px] font-mono opacity-75">{vehicle.vehicleNumber}</div>
                            </div>
                            <div className="text-right">
                              <div className="text-[10px] uppercase tracking-wider opacity-70">{vehicle.movementStatus}</div>
                              <div className="font-mono font-bold">{Number(vehicle.speed || 0).toFixed(0)} km/h</div>
                            </div>
                          </div>
                        </button>
                      ))
                    : filteredHistoryTrips.map((trip) => (
                        <button
                          key={trip._id}
                          onClick={() => {
                            setSelectedDashboardTrip(trip);
                            setReplayIndex(trip.routePoints.length ? trip.routePoints.length - 1 : 0);
                          }}
                          className={`w-full border rounded-[18px] p-3 text-left ${selectedDashboardTrip?._id === trip._id ? "border-black bg-black text-white" : "border-neutral-200 bg-white text-neutral-900"}`}
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <div className="font-bold">{trip.driverName}</div>
                              <div className="text-[10px] font-mono opacity-75">{trip.vehicleNumber}</div>
                            </div>
                            <div className="text-right">
                              <div className="text-[10px] uppercase tracking-wider opacity-70">{trip.status}</div>
                              <div className="font-mono font-bold">{trip.totalDistance.toFixed(1)} km</div>
                            </div>
                          </div>
                        </button>
                      ))}
                </div>
              </div>
            </div>
          )}

          {/* MOBILE TAB: PROFILE */}
          {mobileTab === "profile" && (
            <div className="pb-28">
              {renderProfilePage()}
            </div>
          )}

        </main>

        {/* Rebranded PWA Bottom Navigation Bar */}
        <nav className="adex-bottom-nav">
          {mobileNavItems.map((nav) => {
            const IconComponent = nav.icon;
            const isActive = mobileTab === nav.id;
            return (
              <button
                key={nav.id}
                onClick={() => {
                  setMobileTab(nav.id as any);
                  if (nav.id === "home") loadRoleDashboard();
                  else if (nav.id === "history") loadOperations();
                  else if (nav.id === "dailyops") resetWizardForm();
                  else if (nav.id === "wallet") loadDriverEarnings();
                  else if (nav.id === "tracking") {
                    fetchLiveVehicles();
                    fetchTripDashboard();
                    loadTrackingMapConfig();
                  }
                }}
                className={`adex-nav-item ${isActive ? "adex-nav-item-active" : ""}`}
              >
                <IconComponent className="w-5 h-5" />
                <span>{nav.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Global Toasts Notifier */}
        <div className="fixed bottom-20 left-4 right-4 z-50 space-y-2 pointer-events-none">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`p-3 rounded-lg shadow-md border text-xs flex items-center gap-2.5 bg-white text-neutral-900 animate-fade-in ${
                toast.type === "success"
                  ? "border-green-200"
                  : toast.type === "error"
                  ? "border-red-200"
                  : "border-neutral-250"
              }`}
            >
              {toast.type === "success" ? (
                <CheckCircle2 className="w-4 h-4 text-green-600 flex-shrink-0" />
              ) : toast.type === "error" ? (
                <XCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0" />
              )}
              <span className="font-semibold">{toast.message}</span>
            </div>
          ))}
        </div>

        {/* Global Confirm Popup dialog */}
        {confirmModal.isOpen && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
            <div className="bg-white rounded-lg border border-neutral-200 p-5 max-w-sm w-full space-y-4">
              <h3 className="text-xs font-bold text-neutral-950 uppercase tracking-wider">{confirmModal.title}</h3>
              <p className="text-[11px] text-neutral-500 leading-relaxed">{confirmModal.message}</p>
              <div className="flex gap-2 justify-end">
                <button
                  onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
                  className="adex-btn-secondary py-1.5 px-3 text-xs"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    confirmModal.onConfirm();
                    setConfirmModal(prev => ({ ...prev, isOpen: false }));
                  }}
                  className={`py-1.5 px-3 rounded-lg text-xs font-semibold cursor-pointer ${
                    confirmModal.isDestructive ? "bg-red-600 text-white hover:bg-red-700" : "adex-btn-primary"
                  }`}
                >
                  {confirmModal.confirmText || "Confirm"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Admin Detail Modal Drawer */}
        {reviewingOp && (
          <div className="fixed inset-0 bg-black/55 backdrop-blur-xs flex items-center justify-end z-50 animate-fade-in">
            <div className="bg-white rounded-l-xl border-l border-neutral-200 p-5 max-w-md w-full h-full space-y-4 overflow-y-auto">
              <div className="flex justify-between items-center pb-2 border-b border-neutral-100">
                <h3 className="text-sm font-bold text-neutral-950 uppercase tracking-wider block font-mono">Review Submission</h3>
                <button onClick={() => setReviewingOp(null)} className="p-1 hover:bg-neutral-100 rounded">
                  <X className="w-5 h-5 text-neutral-400" />
                </button>
              </div>
              <div className="text-xs space-y-3">
                <div className="flex justify-between font-mono bg-neutral-50 p-2.5 rounded text-neutral-800">
                  <span>Driver: <b>{(reviewingOp as any).driverName}</b></span>
                  <span>Date: <b>{reviewingOp.date}</b></span>
                </div>
                <div className="space-y-1 bg-neutral-50 p-3 rounded border border-neutral-200 leading-normal">
                  <div className="flex justify-between"><span>Uber Pay:</span><span className="font-mono font-semibold">{formatNaira(reviewingOp.income.uberPay)}</span></div>
                  <div className="flex justify-between"><span>Offline Cash:</span><span className="font-mono font-semibold">{formatNaira(reviewingOp.income.offlinePay)}</span></div>
                  <div className="flex justify-between text-red-600"><span>Expenses:</span><span className="font-mono font-semibold">-{formatNaira(reviewingOp.expenses.totalExpenses)}</span></div>
                  <div className="flex justify-between border-t border-neutral-200 pt-1.5 mt-1 font-bold text-black text-sm"><span>Net Earnings:</span><span className="font-mono">{formatNaira(reviewingOp.earnings)}</span></div>
                </div>

                {/* Receipts listing with Base64 previews */}
                {reviewingOp.receipts && reviewingOp.receipts.length > 0 && (
                  <div className="space-y-2">
                    <span className="text-[10px] font-bold text-neutral-450 uppercase block font-mono">Uploaded Receipt Photos ({reviewingOp.receipts.length})</span>
                    <div className="grid grid-cols-2 gap-2">
                      {reviewingOp.receipts.map((rcpt: any) => (
                        <div key={rcpt.id} className="p-2 bg-neutral-50 border border-neutral-150 rounded-lg space-y-1.5 flex flex-col justify-between">
                          <span className="font-bold text-[10px] text-neutral-700 block">{rcpt.category}</span>
                          {rcpt.photoUrl && (
                            rcpt.photoUrl.toLowerCase().endsWith(".pdf") || rcpt.photoUrl.includes("application/pdf") ? (
                              <div
                                onClick={() => window.open(rcpt.photoUrl)}
                                className="w-full h-20 bg-white hover:bg-neutral-100 flex flex-col items-center justify-center rounded border border-neutral-200 cursor-pointer text-neutral-600 space-y-1"
                              >
                                <FileText className="w-6 h-6 text-red-500" />
                                <span className="text-[10px] font-semibold">View PDF</span>
                              </div>
                            ) : (
                              <img src={rcpt.photoUrl} className="w-full h-20 object-cover rounded border border-neutral-200 cursor-pointer" alt="Receipt preview" onClick={() => window.open(rcpt.photoUrl)} />
                            )
                          )}
                          <span className="font-mono font-bold text-neutral-900 text-xs block text-right mt-1">{formatNaira(rcpt.amount)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {reviewingOp.notes && (
                  <div className="p-2.5 bg-neutral-50 border border-neutral-200 rounded text-neutral-700">
                    <span className="text-[9px] font-bold text-neutral-450 block uppercase font-mono mb-0.5">Operator Notes</span>
                    <p className="italic">"{reviewingOp.notes}"</p>
                  </div>
                )}
              </div>

              {reviewingOp.status === "Submitted" && (
                <div className="space-y-3 pt-3 border-t border-neutral-100">
                  <form onSubmit={handleRejectOp} className="space-y-2">
                    <label className="adex-label text-[9px]">Correction Comment (If Rejecting)</label>
                    <input
                      type="text"
                      placeholder="Specify corrections needed..."
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      className="adex-input text-xs"
                    />
                    <div className="flex gap-2">
                      <button type="submit" disabled={reviewLoading} className="flex-1 bg-red-600 text-white font-bold py-2.5 rounded text-xs">
                        Reject
                      </button>
                      <button type="button" onClick={() => handleApproveOp(reviewingOp._id)} disabled={reviewLoading} className="flex-1 adex-btn-primary py-2.5 text-xs">
                        Approve
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          </div>
        )}

      </div>
    );
  }

  // -------------------------------------------------------------
  // DESKTOP WIDE SCREEN EXPERIENCE
  // -------------------------------------------------------------
  return (
    <div className="adex-app-shell adex-desktop-shell min-h-screen flex flex-col md:flex-row font-sans">
      
      {/* compact warnings & offline indicators */}
      {!isOnline && (
        <div className="fixed top-0 left-0 right-0 z-50 bg-amber-600 text-white text-center py-2 px-4 shadow-md text-xs font-bold leading-relaxed flex items-center justify-center gap-2">
          <AlertCircle className="w-4 h-4 animate-bounce" />
          Offline status active. Read-only fallback enabled. Changes will sync upon connection recovery.
        </div>
      )}

      {/* SIDEBAR NAVIGATION FOR DESKTOP */}
      <aside className={`adex-desktop-sidebar hidden md:flex flex-col flex-shrink-0 transition-all duration-300 ${desktopSidebarCollapsed ? "md:w-24" : "md:w-72"}`}>
        <div className="p-5 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-3">
          <div className={`flex items-center min-w-0 ${desktopSidebarCollapsed ? "justify-center" : "gap-3"}`}>
            <img src="/adexng_logo.png" className="w-8 h-8 rounded" alt="ADEXNG Logo" />
            {!desktopSidebarCollapsed && (
              <div className="min-w-0">
                <h1 className="text-base font-bold tracking-tight text-neutral-950 uppercase font-mono leading-none">ADEXNG</h1>
                <span className="text-[9px] font-bold text-neutral-500 uppercase tracking-widest block mt-1">FLEET COMMAND</span>
              </div>
            )}
          </div>
          <button
            onClick={() => setDesktopSidebarCollapsed((prev) => !prev)}
            aria-label={desktopSidebarCollapsed ? "Expand app sidebar" : "Collapse app sidebar"}
            title={desktopSidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="w-10 h-10 shrink-0 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-950 flex items-center justify-center text-neutral-600 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-900 cursor-pointer transition-colors"
          >
            {desktopSidebarCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        </div>

        {/* Navigation Tabs List */}
        <nav className={`flex-1 py-4 space-y-1 overflow-y-auto ${desktopSidebarCollapsed ? "px-2" : "px-3"}`}>
          <button
            onClick={() => { setActiveTab("dashboard"); loadRoleDashboard(); }}
            title="Dashboard"
            className={`w-full flex items-center ${desktopSidebarCollapsed ? "justify-center" : "gap-3"} px-3 py-2.5 rounded-lg text-xs font-semibold transition-all text-left cursor-pointer ${
              activeTab === "dashboard" ? "bg-black text-white shadow-sm" : "text-neutral-600 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-neutral-900 hover:text-black dark:hover:text-white"
            }`}
          >
            <LayoutDashboard className="w-4 h-4" />
            {!desktopSidebarCollapsed && "Dashboard"}
          </button>

          {isAdmin && (
            <button
              onClick={() => { setActiveTab("drivers"); loadDrivers(); }}
              title="Drivers"
              className={`w-full flex items-center ${desktopSidebarCollapsed ? "justify-center" : "gap-3"} px-3 py-2.5 rounded-lg text-xs font-semibold transition-all text-left cursor-pointer ${
                activeTab === "drivers" ? "bg-black text-white shadow-sm" : "text-neutral-600 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-neutral-900 hover:text-black dark:hover:text-white"
              }`}
            >
              <Users className="w-4 h-4" />
              {!desktopSidebarCollapsed && "Drivers"}
            </button>
          )}

          {isAdmin && (
            <button
              onClick={() => { setActiveTab("vehicles"); loadVehicles(); }}
              title="Vehicles"
              className={`w-full flex items-center ${desktopSidebarCollapsed ? "justify-center" : "gap-3"} px-3 py-2.5 rounded-lg text-xs font-semibold transition-all text-left cursor-pointer ${
                activeTab === "vehicles" ? "bg-black text-white shadow-sm" : "text-neutral-600 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-neutral-900 hover:text-black dark:hover:text-white"
              }`}
            >
              <Car className="w-4 h-4" />
              {!desktopSidebarCollapsed && "Vehicles"}
            </button>
          )}

          <button
            onClick={() => { setActiveTab("trips"); fetchTripList(); }}
            title="Trips"
            className={`w-full flex items-center ${desktopSidebarCollapsed ? "justify-center" : "gap-3"} px-3 py-2.5 rounded-lg text-xs font-semibold transition-all text-left cursor-pointer ${
              activeTab === "trips" ? "bg-black text-white shadow-sm" : "text-neutral-600 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-neutral-900 hover:text-black dark:hover:text-white"
            }`}
          >
            <Navigation className="w-4 h-4" />
            {!desktopSidebarCollapsed && "Trips"}
          </button>

          <button
            onClick={() => { setActiveTab("operations"); loadOperations(); }}
            title="Daily Operations"
            className={`w-full flex items-center ${desktopSidebarCollapsed ? "justify-center" : "gap-3"} px-3 py-2.5 rounded-lg text-xs font-semibold transition-all text-left cursor-pointer ${
              activeTab === "operations" ? "bg-black text-white shadow-sm" : "text-neutral-600 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-neutral-900 hover:text-black dark:hover:text-white"
            }`}
          >
            <ReceiptText className="w-4 h-4" />
            {!desktopSidebarCollapsed && "Daily Operations"}
          </button>

          {isAdmin && (
            <button
              onClick={() => { setActiveTab("tracking"); fetchLiveVehicles(); fetchTripDashboard(); loadTrackingMapConfig(); }}
              title="Location Tracking"
              className={`w-full flex items-center ${desktopSidebarCollapsed ? "justify-center" : "gap-3"} px-3 py-2.5 rounded-lg text-xs font-semibold transition-all text-left cursor-pointer ${
                activeTab === "tracking" ? "bg-black text-white shadow-sm" : "text-neutral-600 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-neutral-900 hover:text-black dark:hover:text-white"
              }`}
            >
              <Map className="w-4 h-4" />
              {!desktopSidebarCollapsed && "Location Tracking"}
            </button>
          )}

          <button
            onClick={() => { setActiveTab("reports"); loadReports(); }}
            title="Reports"
            className={`w-full flex items-center ${desktopSidebarCollapsed ? "justify-center" : "gap-3"} px-3 py-2.5 rounded-lg text-xs font-semibold transition-all text-left cursor-pointer ${
              activeTab === "reports" ? "bg-black text-white shadow-sm" : "text-neutral-600 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-neutral-900 hover:text-black dark:hover:text-white"
            }`}
          >
            <FileText className="w-4 h-4" />
            {!desktopSidebarCollapsed && "Reports"}
          </button>




          <button
            onClick={() => { setActiveTab("profile"); }}
            title="Profile"
            className={`w-full flex items-center ${desktopSidebarCollapsed ? "justify-center" : "gap-3"} px-3 py-2.5 rounded-lg text-xs font-semibold transition-all text-left cursor-pointer ${
              activeTab === "profile" ? "bg-black text-white shadow-sm" : "text-neutral-600 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-neutral-900 hover:text-black dark:hover:text-white"
            }`}
          >
            <User className="w-4 h-4" />
            {!desktopSidebarCollapsed && "Profile"}
          </button>
        </nav>

        {/* Sidebar Footer User Details */}
        <div className={`p-4 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-950 flex flex-col gap-3 ${desktopSidebarCollapsed ? "items-center" : ""}`}>
          <div className={`flex items-center ${desktopSidebarCollapsed ? "justify-center" : "gap-2.5"} w-full`}>
            <div className="w-8 h-8 rounded-lg bg-black text-white flex items-center justify-center font-bold text-xs uppercase shadow-sm">
              {auth.user?.name.slice(0, 2)}
            </div>
            {!desktopSidebarCollapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-neutral-900 dark:text-neutral-100 truncate leading-none mb-0.5">{auth.user?.name}</p>
                <span className="text-[9px] text-neutral-500 dark:text-neutral-400 font-mono tracking-wide uppercase">{auth.user?.role}</span>
              </div>
            )}
          </div>
          <button
            onClick={handleLogout}
            title="Sign Out"
            className={`text-left py-1.5 px-2.5 border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg text-[10px] font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${desktopSidebarCollapsed ? "w-10 h-10 px-0" : "w-full"}`}
          >
            <LogOut className="w-3.5 h-3.5" />
            {!desktopSidebarCollapsed && "Sign Out"}
          </button>
        </div>
      </aside>

      {/* MAIN WORKSPACE CONTENT CONTAINER */}
      <main className="flex-1 p-5 md:p-8 xl:p-10 overflow-x-hidden">
        {/* TAB 1: DASHBOARD VIEW */}
        {activeTab === "dashboard" && (
          <div className="space-y-6 animate-fade-in">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-neutral-900">
                  {isAdmin ? "Operations Command Dashboard" : "Earnings Command Dashboard"}
                </h2>
                <p className="text-neutral-500 text-xs mt-0.5">{getReadableTodayString()}</p>
              </div>
              <div className="flex items-center gap-2 bg-white border border-neutral-200 rounded-lg p-1.5">
                <Calendar className="w-4 h-4 text-neutral-400 ml-1" />
                <input
                  type="date"
                  value={summaryDate}
                  onChange={(e) => {
                    setSummaryDate(e.target.value);
                    loadRoleDashboard(e.target.value);
                  }}
                  className="bg-transparent text-xs text-neutral-800 font-semibold focus:outline-none cursor-pointer pr-1"
                />
              </div>
            </div>
            {isAdmin ? (
              <>
                <div className="rounded-[30px] bg-black text-white p-7">
                  <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-6">
                    <div className="max-w-2xl">
                      <div className="text-[10px] uppercase tracking-[0.24em] font-bold text-neutral-400">Operations command</div>
                      <div className="text-4xl font-black font-mono tracking-tight mt-3">{formatNaira(adminDashboard?.approvedEarnings.today || 0)}</div>
                      <p className="text-sm text-neutral-300 mt-3 leading-relaxed">
                        Official approved earnings cleared today across the fleet. This command surface keeps approvals, rankings, and live movement in one enterprise overview.
                      </p>
                    </div>
                    <div className="grid grid-cols-2 gap-3 min-w-full xl:min-w-[360px] xl:max-w-[420px]">
                      <div className="rounded-[24px] border border-white/10 px-4 py-4">
                        <div className="text-[10px] uppercase tracking-[0.22em] font-bold text-neutral-400">Pending approval</div>
                        <div className="text-2xl font-black font-mono tracking-tight mt-3">{adminDashboard?.approval.pendingApprovalCount || 0}</div>
                      </div>
                      <div className="rounded-[24px] border border-white/10 px-4 py-4">
                        <div className="text-[10px] uppercase tracking-[0.22em] font-bold text-neutral-400">Compliance</div>
                        <div className="text-2xl font-black font-mono tracking-tight mt-3">{adminDashboard?.approval.compliancePercentage || 0}%</div>
                      </div>
                      <button
                        onClick={() => { setActiveTab("tracking"); fetchTripDashboard(); loadTrackingMapConfig(); }}
                        className="rounded-2xl bg-white text-black py-3 px-4 text-sm font-bold flex items-center justify-center gap-2"
                      >
                        <Map className="w-4 h-4" /> Open Trip Dashboard
                      </button>
                      <button
                        onClick={() => setActiveTab("operations")}
                        className="rounded-2xl border border-white/10 py-3 px-4 text-sm font-bold flex items-center justify-center gap-2"
                      >
                        <ReceiptText className="w-4 h-4" /> Review Operations
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
                  {[
                    { title: "Approved Week", value: formatNaira(adminDashboard?.approvedEarnings.week || 0) },
                    { title: "Approved Month", value: formatNaira(adminDashboard?.approvedEarnings.month || 0) },
                    { title: "Vehicles Online", value: adminDashboard?.fleet.vehiclesOnline || 0 },
                    { title: "Active Trips", value: adminDashboard?.fleet.activeTrips || 0 },
                  ].map((card) => (
                    <div key={card.title} className="bg-white border border-neutral-200 rounded-2xl p-5">
                      <div className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest">{card.title}</div>
                      <div className="text-2xl font-black font-mono tracking-tight text-neutral-950 mt-3">{card.value}</div>
                    </div>
                  ))}
                </div>

                <div className="grid xl:grid-cols-12 gap-6">
                  <div className="xl:col-span-7 bg-white border border-neutral-200 rounded-2xl p-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-bold uppercase tracking-wider text-neutral-950">Top earners this month</h3>
                        <p className="text-xs text-neutral-500 mt-1">Recognition is driven by approved earnings only.</p>
                      </div>
                      <Trophy className="w-4 h-4 text-neutral-400" />
                    </div>
                    <div className="space-y-3">
                      {(adminDashboard?.topEarners || []).map((entry) => (
                        <div key={entry.driverId} className="border border-neutral-200 rounded-2xl p-4 flex items-center justify-between">
                          <div>
                            <div className="text-xs font-bold uppercase tracking-widest text-neutral-400">Rank #{entry.rank}</div>
                            <div className="text-lg font-bold text-neutral-950 mt-1">{entry.driverName}</div>
                            <div className="text-[11px] text-neutral-500 font-mono mt-1">{entry.vehicleNumber}</div>
                          </div>
                          <div className="text-right">
                            <div className="text-2xl font-black font-mono tracking-tight text-neutral-950">{formatNaira(entry.earnings)}</div>
                            <div className="text-[10px] text-neutral-400 uppercase tracking-wider mt-1">Monthly approved</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="xl:col-span-5 space-y-6">
                    <div className="bg-white border border-neutral-200 rounded-2xl p-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold uppercase tracking-wider text-neutral-950">Approval and fleet pulse</h3>
                        <CircleDot className="w-4 h-4 text-neutral-400" />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="rounded-2xl border border-neutral-200 p-4">
                          <div className="text-[10px] uppercase tracking-widest text-neutral-400 font-bold">Approved today</div>
                          <div className="text-xl font-black font-mono text-neutral-950 mt-2">{adminDashboard?.approval.approvedTodayCount || 0}</div>
                        </div>
                        <div className="rounded-2xl border border-neutral-200 p-4">
                          <div className="text-[10px] uppercase tracking-widest text-neutral-400 font-bold">Submitted today</div>
                          <div className="text-xl font-black font-mono text-neutral-950 mt-2">{adminDashboard?.approval.submittedTodayCount || 0}</div>
                        </div>
                        <div className="rounded-2xl border border-neutral-200 p-4">
                          <div className="text-[10px] uppercase tracking-widest text-neutral-400 font-bold">Completed trips</div>
                          <div className="text-xl font-black font-mono text-neutral-950 mt-2">{adminDashboard?.fleet.completedTrips || 0}</div>
                        </div>
                        <div className="rounded-2xl border border-neutral-200 p-4">
                          <div className="text-[10px] uppercase tracking-widest text-neutral-400 font-bold">Paused trips</div>
                          <div className="text-xl font-black font-mono text-neutral-950 mt-2">{adminDashboard?.fleet.pausedTrips || 0}</div>
                        </div>
                      </div>
                    </div>

                    <div className="bg-white border border-neutral-200 rounded-2xl p-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold uppercase tracking-wider text-neutral-950">Approval queue</h3>
                        <ShieldCheck className="w-4 h-4 text-neutral-400" />
                      </div>
                      <div className="space-y-3">
                        {operations
                          .filter((op) => op.status === "Submitted" || op.status === "Reviewed")
                          .slice(0, 4)
                          .map((op: any) => (
                            <button
                              key={op._id}
                              onClick={() => setReviewingOp(op)}
                              className="w-full text-left rounded-[22px] border border-neutral-200 p-4 hover:bg-neutral-50 transition-colors"
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div>
                                  <div className="font-bold text-neutral-950">{op.driverName || "Driver"}</div>
                                  <div className="text-[10px] text-neutral-500 font-mono mt-1">{formatLagosHumanDate(op.date)} • {op.vehicleNumber || "No vehicle"}</div>
                                </div>
                                {getStatusBadge(op.status)}
                              </div>
                              <div className="mt-3 flex items-center justify-between text-[11px] text-neutral-500">
                                <span>Awaiting finance and ops review</span>
                                <span className="font-black font-mono text-neutral-950">{formatNaira(op.earnings)}</span>
                              </div>
                            </button>
                          ))}
                      </div>
                    </div>

                    <div className="bg-white border border-neutral-200 rounded-2xl p-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold uppercase tracking-wider text-neutral-950">Recent approved operations</h3>
                        <CheckCircle2 className="w-4 h-4 text-neutral-400" />
                      </div>
                      <div className="space-y-3">
                        {(adminDashboard?.recentApprovedOperations || []).map((op) => (
                          <div key={op._id} className="rounded-[22px] border border-neutral-200 p-4">
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <div className="font-bold text-neutral-950">{op.driverName}</div>
                                <div className="text-[10px] text-neutral-500 font-mono mt-1">{formatLagosHumanDate(op.date)} • {op.vehicleNumber}</div>
                              </div>
                              <div className="text-right">
                                <div className="font-black font-mono text-neutral-950">{formatNaira(op.earnings)}</div>
                                <div className="text-[10px] text-neutral-400 uppercase tracking-wider mt-1">cash {formatNaira(op.cashInHand)}</div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="rounded-[30px] bg-black text-white p-7">
                  <div className="flex items-start justify-between gap-6">
                    <div>
                      <div className="text-[10px] uppercase tracking-[0.24em] font-bold text-neutral-400">{driverHeroLabel}</div>
                      <div className="text-4xl font-black font-mono tracking-tight mt-3">{formatNaira(driverHeroValue)}</div>
                      <p className="text-sm text-neutral-300 mt-3 max-w-xl leading-relaxed">
                        {driverPendingApproval
                          ? "You have submitted a report, but official weekly and monthly standings update only after approval."
                          : "Your official totals, recognition, and weekly bonus base all track approved earnings."}
                      </p>
                    </div>
                    <div className="flex flex-col gap-3 min-w-[220px]">
                      <button onClick={() => setActiveTab("operations")} className="rounded-2xl bg-white text-black py-3 px-4 text-sm font-bold flex items-center justify-center gap-2">
                        <ReceiptText className="w-4 h-4" /> Submit Daily Operations
                      </button>
                      <button onClick={() => setActiveTab("trips")} className="rounded-2xl border border-white/10 py-3 px-4 text-sm font-bold flex items-center justify-center gap-2">
                        <History className="w-4 h-4" /> Open Shift History
                      </button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
                  <div className="bg-white border border-neutral-200 rounded-2xl p-5">
                    <div className="text-[10px] uppercase tracking-widest text-neutral-400 font-bold">Week to date</div>
                    <div className="text-2xl font-black font-mono text-neutral-950 mt-3">{formatNaira(driverEarnings?.weekToDateEarnings || 0)}</div>
                  </div>
                  <div className="bg-white border border-neutral-200 rounded-2xl p-5">
                    <div className="text-[10px] uppercase tracking-widest text-neutral-400 font-bold">Month to date</div>
                    <div className="text-2xl font-black font-mono text-neutral-950 mt-3">{formatNaira(driverEarnings?.monthToDateEarnings || 0)}</div>
                  </div>
                  <div className="bg-white border border-neutral-200 rounded-2xl p-5">
                    <div className="text-[10px] uppercase tracking-widest text-neutral-400 font-bold">Current rank</div>
                    <div className="text-2xl font-black font-mono text-neutral-950 mt-3">
                      {driverEarnings?.monthlyRank.rank ? `#${driverEarnings.monthlyRank.rank}` : "--"}
                    </div>
                  </div>
                  <div className="bg-white border border-neutral-200 rounded-2xl p-5">
                    <div className="text-[10px] uppercase tracking-widest text-neutral-400 font-bold">Best day this month</div>
                    <div className="text-2xl font-black font-mono text-neutral-950 mt-3">{formatNaira(driverEarnings?.monthlyBestDay?.earnings || 0)}</div>
                    <div className="text-[11px] text-neutral-500 mt-2">{driverEarnings?.monthlyBestDay ? formatLagosHumanDate(driverEarnings.monthlyBestDay.date) : "No approved day yet"}</div>
                  </div>
                </div>

                <div className="grid xl:grid-cols-12 gap-6">
                  <div className="xl:col-span-7 bg-white border border-neutral-200 rounded-2xl p-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-bold uppercase tracking-wider text-neutral-950">Weekly earnings progress</h3>
                        <p className="text-xs text-neutral-500 mt-1">{driverEarnings?.weekStart} - {driverEarnings?.weekEnd}</p>
                      </div>
                      <div className="text-sm font-black font-mono text-neutral-950">{formatNaira(driverEarnings?.weekToDateEarnings || 0)}</div>
                    </div>
                    <div className="grid grid-cols-7 gap-3">
                      {(driverEarnings?.weekProgress || []).map((point) => (
                        <div key={point.date} className="space-y-3">
                          <div className={`h-36 rounded-[24px] border px-3 py-4 flex flex-col justify-end ${point.isApproved ? "border-neutral-900" : "border-neutral-200 bg-neutral-50"}`}>
                            <div className="text-lg font-black font-mono text-neutral-950 leading-none">{point.earnings > 0 ? `${Math.round(point.earnings / 1000)}k` : "--"}</div>
                            <div className={`mt-4 h-3 rounded-full ${point.isApproved ? "bg-black" : "bg-neutral-200"}`}></div>
                          </div>
                          <div className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 text-center">{point.label}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="xl:col-span-5 bg-white border border-neutral-200 rounded-2xl p-6 space-y-4">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-neutral-950">Recent approved and submitted reports</h3>
                    {operations.slice(0, 5).map((op: any) => (
                      <div key={op._id} className="rounded-[22px] border border-neutral-200 p-4">
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="text-[10px] uppercase tracking-widest text-neutral-400 font-bold">{formatLagosHumanDate(op.date)}</div>
                            <div className="text-2xl font-black font-mono text-neutral-950 mt-2">{formatNaira(op.earnings)}</div>
                          </div>
                          {getStatusBadge(op.status)}
                        </div>
                        <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-neutral-100 text-[11px]">
                          <div><span className="block uppercase tracking-wider text-[9px] font-bold text-neutral-400">Expenses</span><span className="font-mono text-neutral-700">{formatNaira(op.expenses.totalExpenses)}</span></div>
                          <div><span className="block uppercase tracking-wider text-[9px] font-bold text-neutral-400">Cash pocket</span><span className="font-mono font-bold text-neutral-900">{formatNaira(op.cash.cashInHand)}</span></div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {/* TAB 2: DRIVERS VIEW */}
        {activeTab === "drivers" && isAdmin && (
          <div className="space-y-6 animate-fade-in">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-neutral-900">Drivers Registry</h2>
                <p className="text-neutral-500 text-xs mt-0.5">Manage operator credentials and active driver roster</p>
              </div>
              <button
                onClick={() => setShowAddDriverModal(true)}
                className="adex-btn-primary py-2 px-4 text-xs flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" /> Add Driver
              </button>
            </div>

            <div className="bg-white border border-neutral-200 rounded-lg p-3 flex items-center gap-2">
              <Search className="w-4 h-4 text-neutral-400" />
              <input
                type="text"
                placeholder="Search driver by name, code, vehicle..."
                value={driverSearch}
                onChange={(e) => setDriverSearch(e.target.value)}
                className="bg-transparent text-xs text-neutral-800 focus:outline-none w-full"
              />
            </div>

            <div className="bg-white border border-neutral-200 rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-neutral-150 text-neutral-450 uppercase font-mono font-bold bg-neutral-50">
                      <th className="px-6 py-3">Driver Code</th>
                      <th className="px-6 py-3">Full Name</th>
                      <th className="px-6 py-3">Phone</th>
                      <th className="px-6 py-3">Email</th>
                      <th className="px-6 py-3">Assigned Plate</th>
                      <th className="px-6 py-3">Status</th>
                      <th className="px-6 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {availDrivers
                      .filter(d => d.fullName.toLowerCase().includes(driverSearch.toLowerCase()) || d.driverCode.toLowerCase().includes(driverSearch.toLowerCase()) || d.vehicleNumber.toLowerCase().includes(driverSearch.toLowerCase()))
                      .map((d) => (
                        <tr key={d._id} className="hover:bg-neutral-50">
                          <td className="px-6 py-4 font-mono font-bold text-neutral-900">{d.driverCode}</td>
                          <td className="px-6 py-4 font-semibold text-neutral-950">{d.fullName}</td>
                          <td className="px-6 py-4 text-neutral-600">{d.phone}</td>
                          <td className="px-6 py-4 text-neutral-500">{(d as any).email || "N/A"}</td>
                          <td className="px-6 py-4 font-mono">{d.vehicleNumber}</td>
                          <td className="px-6 py-4">
                            {d.isActive ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-green-50 text-green-700 border border-green-200">Active</span>
                            ) : (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-50 text-red-700 border border-red-200">Inactive</span>
                            )}
                          </td>
                          <td className="px-6 py-4 text-right space-x-2">
                            <button
                              onClick={() => {
                                setEditingDriver(d);
                                setEditDriverName(d.fullName);
                                setEditDriverPhone(d.phone);
                                setEditDriverVehicle(d.vehicleNumber);
                                setEditDriverActive(d.isActive);
                              }}
                              className="text-neutral-600 hover:text-black font-semibold text-[11px]"
                            >
                              Edit
                            </button>
                            {d.isActive && (
                              <button
                                onClick={() => handleDeactivateDriver(d._id)}
                                className="text-red-700 hover:text-red-700 font-semibold text-[11px]"
                              >
                                Disable
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: VEHICLES VIEW */}
        {activeTab === "vehicles" && isAdmin && (
          <div className="space-y-6 animate-fade-in">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-neutral-900">Vehicles Fleet</h2>
                <p className="text-neutral-500 text-xs mt-0.5">Manage transit vehicle catalog and active driver assignments</p>
              </div>
              <button
                onClick={() => setShowAddVehicleModal(true)}
                className="adex-btn-primary py-2 px-4 text-xs flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" /> Add Vehicle
              </button>
            </div>

            <div className="bg-white border border-neutral-200 rounded-lg p-3 flex items-center gap-2">
              <Search className="w-4 h-4 text-neutral-400" />
              <input
                type="text"
                placeholder="Search vehicles by plate number, model, class..."
                value={vehicleSearch}
                onChange={(e) => setVehicleSearch(e.target.value)}
                className="bg-transparent text-xs text-neutral-800 focus:outline-none w-full"
              />
            </div>

            <div className="bg-white border border-neutral-200 rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-neutral-150 text-neutral-450 uppercase font-mono font-bold bg-neutral-50">
                      <th className="px-6 py-3">Plate Number</th>
                      <th className="px-6 py-3">Model</th>
                      <th className="px-6 py-3">Vehicle Class</th>
                      <th className="px-6 py-3">Assigned Operator</th>
                      <th className="px-6 py-3">Status</th>
                      <th className="px-6 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {vehicles
                      .filter(v => v.vehicleNumber.toLowerCase().includes(vehicleSearch.toLowerCase()) || v.model.toLowerCase().includes(vehicleSearch.toLowerCase()) || v.vehicleType.toLowerCase().includes(vehicleSearch.toLowerCase()))
                      .map((v) => (
                        <tr key={v._id} className="hover:bg-neutral-50">
                          <td className="px-6 py-4 font-mono font-bold text-neutral-900">{v.vehicleNumber}</td>
                          <td className="px-6 py-4 font-semibold text-neutral-950">{v.model}</td>
                          <td className="px-6 py-4 text-neutral-600">{v.vehicleType}</td>
                          <td className="px-6 py-4 font-medium text-neutral-700">{(v as any).driverName || "Unassigned"}</td>
                          <td className="px-6 py-4">
                            {v.isActive ? (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-green-50 text-green-700 border border-green-200">Online</span>
                            ) : (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-50 text-red-700 border border-red-200">Decommissioned</span>
                            )}
                          </td>
                          <td className="px-6 py-4 text-right space-x-2">
                            <button
                              onClick={() => {
                                setEditingVehicle(v);
                                setEditVehicleNumber(v.vehicleNumber);
                                setEditVehicleType(v.vehicleType);
                                setEditVehicleModel(v.model);
                                setEditVehicleDriverId(v.driverId || "");
                                setEditVehicleActive(v.isActive);
                              }}
                              className="text-neutral-600 hover:text-black font-semibold text-[11px]"
                            >
                              Edit
                            </button>
                            {v.isActive && (
                              <button
                                onClick={() => handleDeactivateVehicle(v._id)}
                                className="text-red-700 hover:text-red-700 font-semibold text-[11px]"
                              >
                                Remove
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: TRIPS LEDGER */}
        {activeTab === "trips" && (
          <div className="space-y-6 animate-fade-in">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-neutral-900">Trips & Route Ledger</h2>
                <p className="text-neutral-500 text-xs mt-0.5">Real-time trip tracking metrics and status logs</p>
              </div>
              <button
                onClick={fetchTripList}
                className="adex-btn-secondary py-1.5 px-3 text-xs flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Refresh Logs
              </button>
            </div>

            <div className="bg-white border border-neutral-200 rounded-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-neutral-150 text-neutral-450 uppercase font-mono font-bold bg-neutral-50">
                      <th className="px-6 py-3">Start Time</th>
                      <th className="px-6 py-3">Driver</th>
                      <th className="px-6 py-3">Plate</th>
                      <th className="px-6 py-3">Distance</th>
                      <th className="px-6 py-3">Duration</th>
                      <th className="px-6 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {tripList.map((trip) => (
                      <tr key={trip._id} className="hover:bg-neutral-50">
                        <td className="px-6 py-4 font-mono">{new Date(trip.startTime).toLocaleString()}</td>
                        <td className="px-6 py-4 font-semibold text-neutral-900">{(trip as any).driverName || "Driver"}</td>
                        <td className="px-6 py-4 font-mono">{(trip as any).vehicleNumber || "N/A"}</td>
                        <td className="px-6 py-4 font-mono font-bold text-neutral-950">{(trip.totalDistance || 0).toFixed(2)} KM</td>
                        <td className="px-6 py-4 text-neutral-500">{Math.round((trip.duration || 0) / 60)} Mins</td>
                        <td className="px-6 py-4">
                          {trip.status === "Active" ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-green-50 text-green-700 border border-green-200">Active</span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-neutral-100 text-neutral-700 border border-neutral-200">Completed</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: DAILY OPERATIONS VIEW */}
        {activeTab === "operations" && (
          <div className="space-y-6 animate-fade-in">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-neutral-900">Daily Operations Reports</h2>
                <p className="text-neutral-500 text-xs mt-0.5">Submit and review operator daily earnings sheets</p>
              </div>
              {isAdmin && !showAdminAddLog && (
                <button
                  onClick={() => {
                    setShowAdminAddLog(true);
                    setSelectedDriverId("");
                  }}
                  className="adex-btn-primary py-2 px-4 text-xs flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" /> Add Driver Log
                </button>
              )}
            </div>

            {/* Desktop submission card / wizard entry fallback */}
            {(!isAdmin || showAdminAddLog) && (
              <div className="grid lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-8 bg-white border border-neutral-200 p-6 rounded-lg space-y-6">
                  <h3 className="text-sm font-bold text-neutral-950 uppercase tracking-wider pb-3 border-b border-neutral-100">
                    Operations Sheet Submission
                  </h3>
                  <div className="grid sm:grid-cols-2 gap-4">
                    {isAdmin ? (
                      <div>
                        <label className="adex-label">Select Driver</label>
                        <select value={selectedDriverId} onChange={(e) => setSelectedDriverId(e.target.value)} className="adex-input">
                          <option value="">Choose Driver Account</option>
                          {availDrivers.map(d => (
                            <option key={d._id} value={d._id}>{d.fullName} ({d.driverCode})</option>
                          ))}
                        </select>
                      </div>
                    ) : (
                      <div>
                        <label className="adex-label">Driver Profile</label>
                        <input type="text" disabled value={auth.user?.name || ""} className="adex-input bg-neutral-50 font-bold" />
                      </div>
                    )}
                    <div>
                      <label className="adex-label">Date of Shift</label>
                      <input type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)} className="adex-input font-mono" />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 pt-2">
                    <div>
                      <label className="adex-label">Uber Online Pay (₦)</label>
                      <input type="number" placeholder="0" value={uberPay} onChange={(e) => setUberPay(e.target.value === "" ? "" : Number(e.target.value))} className="adex-input font-mono" />
                    </div>
                    <div>
                      <label className="adex-label">Offline Trips Cash (₦)</label>
                      <input type="number" placeholder="0" value={offlinePay} onChange={(e) => setOfflinePay(e.target.value === "" ? "" : Number(e.target.value))} className="adex-input font-mono" />
                    </div>
                    <div>
                      <label className="adex-label">Petrol / Fuel Cost (₦)</label>
                      <input type="number" placeholder="0" value={fuel} onChange={(e) => setFuel(e.target.value === "" ? "" : Number(e.target.value))} className="adex-input font-mono" />
                    </div>
                    <div>
                      <label className="adex-label">Other/Misc Expenses (₦)</label>
                      <input type="number" placeholder="0" value={otherExpenses} onChange={(e) => setOtherExpenses(e.target.value === "" ? "" : Number(e.target.value))} className="adex-input font-mono" />
                    </div>
                    <div>
                      <label className="adex-label">Total Cash Collected (₦)</label>
                      <input type="number" placeholder="0" value={cashCollected} onChange={(e) => setCashCollected(e.target.value === "" ? "" : Number(e.target.value))} className="adex-input font-mono" />
                    </div>
                    <div>
                      <label className="adex-label">Bank Deposit Made (₦)</label>
                      <input type="number" placeholder="0" value={cashDeposit} onChange={(e) => setCashDeposit(e.target.value === "" ? "" : Number(e.target.value))} className="adex-input font-mono" />
                    </div>
                  </div>

                  {/* Desktop receipts list addition (mock upload) */}
                  <div className="space-y-4 pt-3 border-t border-neutral-100">
                    <span className="text-xs font-bold text-neutral-400 uppercase tracking-wider block font-mono">Shift Receipts</span>
                    <div className="p-4 bg-neutral-50 border border-neutral-200 rounded-lg flex items-center gap-4">
                      <select value={activeReceiptCategory} onChange={(e) => setActiveReceiptCategory(e.target.value)} className="adex-input text-xs max-w-[120px]">
                        <option value="Fuel">Fuel</option>
                        <option value="Maintenance">Maintenance</option>
                        <option value="Tolls">Tolls</option>
                        <option value="Misc">Misc</option>
                      </select>
                      <input type="number" placeholder="Receipt Amount" value={activeReceiptAmount} onChange={(e) => setActiveReceiptAmount(e.target.value === "" ? "" : Number(e.target.value))} className="adex-input text-xs font-mono max-w-[150px]" />
                      <input
                        type="file"
                        id="desktopReceiptUpload"
                        accept="image/*,application/pdf"
                        onChange={(e) => handleFileChange(e, false)}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => document.getElementById("desktopReceiptUpload")?.click()}
                        className="adex-btn-secondary text-xs py-2 cursor-pointer"
                        disabled={isUploadingPhoto}
                      >
                        {isUploadingPhoto ? "Uploading..." : activeReceiptPhoto ? "File Selected" : "Upload File"}
                      </button>
                      <button type="button" onClick={handleAddReceipt} className="adex-btn-primary text-xs py-2 px-4">
                        Log Receipt
                      </button>
                    </div>

                    {activeReceiptPhoto && (
                      <div className="flex items-center gap-2 p-2 bg-neutral-50 border border-neutral-150 rounded-lg max-w-sm">
                        {activeReceiptPhoto.toLowerCase().endsWith(".pdf") || activeReceiptPhoto.includes("application/pdf") ? (
                          <div className="w-8 h-8 rounded bg-white border border-neutral-200 flex items-center justify-center text-red-500 cursor-pointer" onClick={() => window.open(activeReceiptPhoto)}>
                            <FileText className="w-4 h-4" />
                          </div>
                        ) : (
                          <img src={activeReceiptPhoto} className="w-8 h-8 rounded object-cover border border-neutral-200 cursor-pointer" onClick={() => window.open(activeReceiptPhoto)} />
                        )}
                        <span className="text-[10px] text-neutral-550 font-mono overflow-hidden text-ellipsis whitespace-nowrap flex-1">
                          {activeReceiptPhoto.startsWith("data:") ? "Base64 Image" : activeReceiptPhoto}
                        </span>
                        <button
                          type="button"
                          onClick={() => setActiveReceiptPhoto(null)}
                          className="text-red-500 hover:text-red-700 text-xs px-1.5 font-bold cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    )}

                    {receiptsList.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {receiptsList.map(r => (
                          <div key={r.id} className="p-2 bg-white border border-neutral-200 rounded-lg flex items-center gap-2 text-xs font-mono shadow-xs">
                            {r.photoUrl && (
                              r.photoUrl.toLowerCase().endsWith(".pdf") || r.photoUrl.includes("application/pdf") ? (
                                <div className="w-8 h-8 rounded bg-neutral-100 border border-neutral-200 flex items-center justify-center text-red-500 cursor-pointer" onClick={() => window.open(r.photoUrl)}>
                                  <FileText className="w-4 h-4" />
                                </div>
                              ) : (
                                <img src={r.photoUrl} className="w-8 h-8 rounded object-cover border border-neutral-200 cursor-pointer" onClick={() => window.open(r.photoUrl)} />
                              )
                            )}
                            <span>{r.category}: <b>{formatNaira(r.amount)}</b></span>
                            <button type="button" onClick={() => handleRemoveReceipt(r.id)} className="text-neutral-400 hover:text-red-500">
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="adex-label">Notes</label>
                    <textarea rows={2} placeholder="Write comments..." value={opNotes} onChange={(e) => setOpNotes(e.target.value)} className="adex-input" />
                  </div>

                  <div className="flex gap-2 justify-end pt-4 border-t border-neutral-100">
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          setShowAdminAddLog(false);
                          setSelectedDriverId("");
                          resetWizardForm();
                        }}
                        className="adex-btn-secondary py-2 px-4"
                      >
                        Cancel
                      </button>
                    )}
                    <button onClick={() => handleSaveOperation("Draft")} className="adex-btn-secondary py-2 px-4">Save Draft</button>
                    <button onClick={() => handleSaveOperation("Submitted")} className="adex-btn-primary py-2 px-5">Submit Log</button>
                  </div>
                </div>

                <div className="lg:col-span-4 bg-neutral-950 text-white p-5 rounded-lg space-y-4 font-mono text-xs">
                  <h4 className="text-xs font-bold text-neutral-400 uppercase tracking-wider font-sans">Statement Summary</h4>
                  <div className="space-y-2 border-b border-neutral-800 pb-3">
                    <div className="flex justify-between"><span>Uber Income:</span><span>{formatNaira(previewIncome)}</span></div>
                    <div className="flex justify-between text-neutral-400"><span>Expenses:</span><span>-{formatNaira(previewExpenses)}</span></div>
                    <div className="flex justify-between font-bold text-white border-t border-neutral-800 pt-1 text-sm"><span>Operator Net:</span><span>{formatNaira(previewEarnings)}</span></div>
                  </div>
                  <div className="space-y-1">
                    <div className="flex justify-between text-neutral-400"><span>Cash Collected:</span><span>{formatNaira(previewCollected)}</span></div>
                    <div className="flex justify-between text-neutral-400"><span>Deposited:</span><span>-{formatNaira(previewDeposit)}</span></div>
                    <div className="flex justify-between text-neutral-400"><span>Brought Forward:</span><span>+{formatNaira(cashBefore)}</span></div>
                    <div className="flex justify-between font-bold border-t border-neutral-800 pt-2 text-white text-sm"><span>Closing Cash Pocket:</span><span>{formatNaira(previewCashInHand)}</span></div>
                  </div>
                </div>
              </div>
            )}

            {/* Admin review list */}
            {isAdmin && (
              <div className="bg-white border border-neutral-200 p-5 rounded-lg space-y-4">
                <div className="pb-3 border-b border-neutral-100 flex justify-between items-center">
                  <h3 className="text-sm font-bold text-neutral-950 uppercase tracking-wider font-sans">Submissions Queue</h3>
                  <select value={operationsStatusFilter} onChange={(e) => setOperationsStatusFilter(e.target.value)} className="bg-transparent text-xs text-neutral-800 font-semibold border border-neutral-200 rounded p-1">
                    <option value="">All Statuses</option>
                    <option value="Submitted">Submitted Queue</option>
                    <option value="Approved">Approved Log</option>
                    <option value="Rejected">Rejected corrections</option>
                    <option value="Draft">Drafts</option>
                  </select>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-neutral-150 text-neutral-450 uppercase font-mono font-bold bg-neutral-50">
                        <th className="px-4 py-2.5">Date</th>
                        <th className="px-4 py-2.5">Driver</th>
                        <th className="px-4 py-2.5">Plate</th>
                        <th className="px-4 py-2.5">Net Earnings</th>
                        <th className="px-4 py-2.5">Closing Cash</th>
                        <th className="px-4 py-2.5">Status</th>
                        <th className="px-4 py-2.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100">
                      {operations
                        .filter(op => operationsStatusFilter === "" ? true : op.status === operationsStatusFilter)
                        .map((op) => (
                          <tr key={op._id} className="hover:bg-neutral-50">
                            <td className="px-4 py-3 font-mono">{op.date}</td>
                            <td className="px-4 py-3 font-semibold text-neutral-955">{(op as any).driverName || "Driver"}</td>
                            <td className="px-4 py-3 font-mono text-neutral-600">{(op as any).vehicleNumber || "N/A"}</td>
                            <td className="px-4 py-3 font-mono text-neutral-900">{formatNaira(op.earnings)}</td>
                            <td className="px-4 py-3 font-mono text-neutral-900">{formatNaira(op.cash.cashInHand)}</td>
                            <td className="px-4 py-3">{getStatusBadge(op.status)}</td>
                            <td className="px-4 py-3 text-right">
                              <button onClick={() => setReviewingOp(op)} className="adex-btn-primary py-1 px-2.5 text-[10px] rounded">Review</button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 6: LOCATION TRACKING VIEW */}
        {activeTab === "tracking" && isAdmin && (
          <div className="space-y-6 animate-fade-in">
            <div className="flex flex-col xl:flex-row justify-between xl:items-start gap-4">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-neutral-900">Trip Map Dashboard</h2>
                <p className="text-neutral-500 text-xs mt-0.5">Admin trip monitoring with a map-first layout, lighter controls, and driver-focused search.</p>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2">
                <button
                  onClick={() => setTrackingViewMode("live")}
                  className={`px-4 py-2 rounded-full text-xs font-bold border ${trackingViewMode === "live" ? "bg-black text-white border-black" : "border-neutral-200 text-neutral-700"}`}
                >
                  Live
                </button>
                <button
                  onClick={() => setTrackingViewMode("history")}
                  className={`px-4 py-2 rounded-full text-xs font-bold border ${trackingViewMode === "history" ? "bg-black text-white border-black" : "border-neutral-200 text-neutral-700"}`}
                >
                  History
                </button>
              </div>
            </div>

            <div className="relative rounded-[34px] border border-neutral-200 bg-white overflow-hidden min-h-[760px] shadow-[0_24px_80px_rgba(0,0,0,0.04)]">
              <div className="absolute top-5 left-5 z-20 flex flex-wrap items-center gap-2">
                <div className="rounded-full border border-neutral-200 bg-white/96 px-3 py-2 text-[10px] font-bold uppercase tracking-[0.18em] text-neutral-500 shadow-sm backdrop-blur-sm">
                  {trackingViewMode === "live" ? `Live vehicles ${filteredTrackingVehicles.length}` : `Trip history ${filteredHistoryTrips.length}`}
                </div>
                <div className="rounded-full border border-neutral-200 bg-white/96 px-3 py-2 text-[10px] font-bold uppercase tracking-[0.18em] text-neutral-500 shadow-sm backdrop-blur-sm">
                  Distance {tripDashboardSummary.totalDistance.toFixed(1)} km
                </div>
                {!trackingMapConfigured && (
                  <div className="rounded-full border border-neutral-200 bg-white/96 px-3 py-2 text-[10px] font-bold uppercase tracking-[0.18em] text-neutral-500 shadow-sm backdrop-blur-sm">
                    Local fallback map active
                  </div>
                )}
              </div>

              <div className="absolute top-5 right-5 z-20 flex items-center gap-2">
                <select
                  value={trackingDriverFilter}
                  onChange={(e) => setTrackingDriverFilter(e.target.value)}
                  className="adex-input h-11 min-w-[220px] bg-white/96 text-xs shadow-sm backdrop-blur-sm"
                >
                  <option value="">All Drivers</option>
                  {availDrivers.map((driver) => (
                    <option key={driver._id} value={driver._id}>{driver.fullName} ({driver.driverCode})</option>
                  ))}
                </select>
                <button
                  onClick={() => {
                    fetchLiveVehicles();
                    fetchTripDashboard();
                  }}
                  className="adex-btn-secondary h-11 px-4 text-xs flex items-center gap-1.5 shadow-sm"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Refresh
                </button>
              </div>

              <div className="h-[760px]">
                <GoogleTripMap
                  apiKey={trackingMapApiKey}
                  vehicles={filteredTrackingVehicles}
                  selectedVehicle={selectedLiveVehicle}
                  selectedTrip={selectedDashboardTrip}
                  playbackIndex={trackingViewMode === "history" && isReplaying ? replayIndex : undefined}
                  onMarkerClick={(vehicle) => {
                    setSelectedLiveVehicle(vehicle);
                    setTrackingViewMode("live");
                  }}
                />
              </div>

              <div className="absolute bottom-5 left-5 z-20 max-w-[280px] rounded-[26px] border border-neutral-200 bg-white/96 p-4 shadow-sm backdrop-blur-sm">
                <div className="text-[10px] font-bold uppercase tracking-[0.18em] text-neutral-400">
                  {trackingViewMode === "live" ? "Fleet pulse" : "History selection"}
                </div>
                <div className="mt-2 text-xl font-black text-neutral-950">
                  {trackingViewMode === "live"
                    ? filteredTrackingVehicles.length
                    : filteredHistoryTrips.length}
                </div>
                <div className="mt-1 text-sm text-neutral-500">
                  {trackingViewMode === "live"
                    ? trackingDriverFilter
                      ? "Driver-specific live vehicle view"
                      : "All live vehicle positions are rendered on the map"
                    : trackingDriverFilter
                    ? "Most recent trip for the selected driver is loaded on the map"
                    : "Select a driver to focus on a trip route or inspect the latest route by default"}
                </div>
              </div>

              <div className="absolute bottom-5 right-5 z-20 w-[340px] rounded-[30px] border border-neutral-200 bg-white/96 shadow-sm backdrop-blur-sm">
                <div className="p-5 space-y-4">
                  {trackingViewMode === "live" ? (
                    <>
                      <h3 className="text-sm font-bold uppercase tracking-wider text-neutral-950">Live vehicle detail</h3>
                      {selectedLiveVehicle ? (
                        <div className="space-y-4">
                          <div>
                            <div className="text-lg font-bold text-neutral-950">{selectedLiveVehicle.driverName}</div>
                            <div className="text-[11px] text-neutral-500 font-mono mt-1">{selectedLiveVehicle.vehicleNumber} • {selectedLiveVehicle.vehicleModel}</div>
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <div className="rounded-2xl border border-neutral-200 p-3">
                              <div className="text-[10px] uppercase tracking-wider text-neutral-400 font-bold">Today</div>
                              <div className="text-lg font-black font-mono text-neutral-950 mt-2">{formatNaira(selectedLiveVehicle.todayEarningsSum)}</div>
                            </div>
                            <div className="rounded-2xl border border-neutral-200 p-3">
                              <div className="text-[10px] uppercase tracking-wider text-neutral-400 font-bold">Cash</div>
                              <div className="text-lg font-black font-mono text-neutral-950 mt-2">{formatNaira(selectedLiveVehicle.todayCashInHand)}</div>
                            </div>
                          </div>
                          <div className="rounded-2xl border border-neutral-200 p-4 space-y-2 text-sm">
                            <div className="flex justify-between"><span className="text-neutral-500">Movement</span><span className="font-bold text-neutral-950">{selectedLiveVehicle.movementStatus}</span></div>
                            <div className="flex justify-between"><span className="text-neutral-500">Trip status</span><span className="font-bold text-neutral-950">{selectedLiveVehicle.tripStatus}</span></div>
                            <div className="flex justify-between"><span className="text-neutral-500">Speed</span><span className="font-bold text-neutral-950">{Number(selectedLiveVehicle.speed || 0).toFixed(0)} km/h</span></div>
                            <div className="flex justify-between"><span className="text-neutral-500">Last ping</span><span className="font-bold text-neutral-950">{selectedLiveVehicle.lastUpdated === "Never" ? "Never" : new Date(selectedLiveVehicle.lastUpdated).toLocaleTimeString()}</span></div>
                          </div>
                        </div>
                      ) : (
                        <div className="rounded-2xl border border-dashed border-neutral-200 p-6 text-sm text-neutral-500">
                          No matching live vehicle is available for this driver selection yet.
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <div className="flex items-center justify-between gap-3">
                        <h3 className="text-sm font-bold uppercase tracking-wider text-neutral-950">Trip playback detail</h3>
                        {selectedDashboardTrip?.routePoints.length ? (
                          <button
                            onClick={() => {
                              if (!isReplaying) setReplayIndex(0);
                              setIsReplaying((prev) => !prev);
                            }}
                            className="adex-btn-primary py-2 px-3 text-xs flex items-center gap-1.5"
                          >
                            {isReplaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                            {isReplaying ? "Pause" : "Replay"}
                          </button>
                        ) : null}
                      </div>
                      {selectedDashboardTrip ? (
                        <div className="space-y-4">
                          <div>
                            <div className="text-lg font-bold text-neutral-950">{selectedDashboardTrip.driverName}</div>
                            <div className="text-[11px] text-neutral-500 font-mono mt-1">{selectedDashboardTrip.vehicleNumber}</div>
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <div className="rounded-2xl border border-neutral-200 p-3">
                              <div className="text-[10px] uppercase tracking-wider text-neutral-400 font-bold">Distance</div>
                              <div className="text-lg font-black font-mono text-neutral-950 mt-2">{selectedDashboardTrip.totalDistance.toFixed(1)} km</div>
                            </div>
                            <div className="rounded-2xl border border-neutral-200 p-3">
                              <div className="text-[10px] uppercase tracking-wider text-neutral-400 font-bold">Duration</div>
                              <div className="text-lg font-black font-mono text-neutral-950 mt-2">{Math.round(selectedDashboardTrip.duration / 60)} min</div>
                            </div>
                          </div>
                          <div className="rounded-2xl border border-neutral-200 p-4 space-y-2 text-sm">
                            <div className="flex justify-between"><span className="text-neutral-500">Status</span><span className="font-bold text-neutral-950">{selectedDashboardTrip.status}</span></div>
                            <div className="flex justify-between"><span className="text-neutral-500">Started</span><span className="font-bold text-neutral-950">{new Date(selectedDashboardTrip.startTime).toLocaleString()}</span></div>
                            <div className="flex justify-between"><span className="text-neutral-500">Ended</span><span className="font-bold text-neutral-950">{selectedDashboardTrip.endTime ? new Date(selectedDashboardTrip.endTime).toLocaleString() : "Live"}</span></div>
                            <div className="flex justify-between"><span className="text-neutral-500">Route points</span><span className="font-bold text-neutral-950">{selectedDashboardTrip.routePoints.length}</span></div>
                          </div>
                        </div>
                      ) : (
                        <div className="rounded-2xl border border-dashed border-neutral-200 p-6 text-sm text-neutral-500">
                          No trip route matches the current selection yet. Choose another driver or refresh the feed.
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 7: REPORTS */}
        {activeTab === "reports" && (
          <div className="space-y-6 animate-fade-in">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-neutral-900">Enterprise Reports</h2>
                <p className="text-neutral-500 text-xs mt-0.5">Audit operations log registry and financial data grids</p>
              </div>
              <button onClick={handleExportCSV} className="adex-btn-primary py-2 px-4 text-xs flex items-center gap-1.5"><Download className="w-4 h-4" /> Export CSV</button>
            </div>
            <div className="bg-white border border-neutral-200 rounded-lg p-4 grid sm:grid-cols-4 gap-3">
              <input type="date" value={reportStartDate} onChange={(e) => setReportStartDate(e.target.value)} className="adex-input text-xs" />
              <input type="date" value={reportEndDate} onChange={(e) => setReportEndDate(e.target.value)} className="adex-input text-xs" />
              <select value={reportStatus} onChange={(e) => setReportStatus(e.target.value)} className="adex-input text-xs">
                <option value="">All Statuses</option>
                <option value="Approved">Approved</option>
                <option value="Submitted">Submitted</option>
                <option value="Rejected">Rejected</option>
                <option value="Draft">Draft</option>
              </select>
              <button onClick={loadReports} className="w-full adex-btn-secondary py-2 text-xs"><Filter className="w-3.5 h-3.5 mr-1" /> Apply Filters</button>
            </div>
            <div className="bg-white border border-neutral-200 rounded-lg overflow-hidden">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-neutral-150 text-neutral-450 uppercase font-mono font-bold bg-neutral-50">
                    <th className="px-6 py-3">Date</th>
                    <th className="px-6 py-3">Driver Name</th>
                    <th className="px-6 py-3">Uber Pay</th>
                    <th className="px-6 py-3">Offline Trips</th>
                    <th className="px-6 py-3">Expenses</th>
                    <th className="px-6 py-3">Cash In Hand</th>
                    <th className="px-6 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {operations.map((op) => (
                    <tr key={op._id} className="hover:bg-neutral-50">
                      <td className="px-6 py-4 font-mono">{op.date}</td>
                      <td className="px-6 py-4 font-semibold text-neutral-900">{op.driverName}</td>
                      <td className="px-6 py-4 font-mono">{formatNaira(op.income.uberPay)}</td>
                      <td className="px-6 py-4 font-mono">{formatNaira(op.income.offlinePay)}</td>
                      <td className="px-6 py-4 font-mono text-neutral-500">{formatNaira(op.expenses.totalExpenses)}</td>
                      <td className="px-6 py-4 font-mono font-bold text-neutral-900">{formatNaira(op.cash.cashInHand)}</td>
                      <td className="px-6 py-4">{getStatusBadge(op.status)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}


        {/* TAB 10: USER PROFILE */}
        {activeTab === "profile" && renderProfilePage()}

      </main>

      {/* CONFIRMATION POPUP MODAL */}
      {confirmModal.isOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-lg border border-neutral-200 p-6 max-w-sm w-full space-y-4">
            <h3 className="text-sm font-bold text-neutral-950 uppercase tracking-wider">{confirmModal.title}</h3>
            <p className="text-xs text-neutral-500 leading-relaxed">{confirmModal.message}</p>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))} className="adex-btn-secondary py-2 px-3 text-xs">Cancel</button>
              <button onClick={() => { confirmModal.onConfirm(); setConfirmModal(prev => ({ ...prev, isOpen: false })); }} className={`py-2 px-3.5 rounded-lg text-xs font-semibold cursor-pointer ${confirmModal.isDestructive ? "bg-red-600 text-white" : "adex-btn-primary"}`}>{confirmModal.confirmText || "Confirm"}</button>
            </div>
          </div>
        </div>
      )}

      {/* Admin detailed review popup drawer */}
      {reviewingOp && (
        <div className="fixed inset-0 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-xl border border-neutral-200 p-6 max-w-lg w-full space-y-4">
            <div className="flex justify-between items-center pb-2 border-b border-neutral-100">
              <h3 className="text-base font-bold text-neutral-950">Review Submission</h3>
              <button onClick={() => setReviewingOp(null)} className="p-1 hover:bg-neutral-100 rounded"><X className="w-4 h-4" /></button>
            </div>
            <div className="text-xs space-y-3">
              <div className="flex justify-between font-mono bg-neutral-50 p-2.5 rounded text-neutral-800">
                <span>Driver: <b>{(reviewingOp as any).driverName}</b></span>
                <span>Date: <b>{reviewingOp.date}</b></span>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-neutral-50 p-3 rounded-lg leading-normal">
                  <span className="text-[9px] font-bold text-neutral-400 uppercase tracking-wider block font-mono mb-1">Income</span>
                  <div>Uber Pay: <span className="font-mono">{formatNaira(reviewingOp.income.uberPay)}</span></div>
                  <div>Offline Cash: <span className="font-mono">{formatNaira(reviewingOp.income.offlinePay)}</span></div>
                </div>
                <div className="bg-neutral-50 p-3 rounded-lg leading-normal">
                  <span className="text-[9px] font-bold text-neutral-400 uppercase tracking-wider block font-mono mb-1">Expenses</span>
                  <div>Fuel Cost: <span className="font-mono">{formatNaira(reviewingOp.expenses.fuel)}</span></div>
                  <div>Other/Misc: <span className="font-mono">{formatNaira(reviewingOp.expenses.otherExpenses)}</span></div>
                </div>
              </div>

              {reviewingOp.receipts && reviewingOp.receipts.length > 0 && (
                <div className="space-y-2">
                  <span className="text-[9px] font-bold text-neutral-450 uppercase block font-mono">Receipt Photos</span>
                  <div className="flex flex-wrap gap-2">
                    {reviewingOp.receipts.map((rcpt: any) => (
                      <div key={rcpt.id} className="p-2 bg-neutral-50 border border-neutral-200 rounded-lg flex items-center gap-2 text-xs font-mono">
                        {rcpt.photoUrl && (
                          rcpt.photoUrl.toLowerCase().endsWith(".pdf") || rcpt.photoUrl.includes("application/pdf") ? (
                            <div className="w-8 h-8 rounded bg-white border border-neutral-200 flex items-center justify-center text-red-500 cursor-pointer" onClick={() => window.open(rcpt.photoUrl)}>
                              <FileText className="w-4 h-4" />
                            </div>
                          ) : (
                            <img src={rcpt.photoUrl} className="w-8 h-8 rounded object-cover cursor-pointer" onClick={() => window.open(rcpt.photoUrl)} />
                          )
                        )}
                        <span>{rcpt.category}: <b>{formatNaira(rcpt.amount)}</b></span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {reviewingOp.status === "Submitted" && (
              <div className="space-y-3 pt-3 border-t border-neutral-100">
                <form onSubmit={handleRejectOp} className="space-y-2">
                  <input type="text" placeholder="Specify corrections..." value={rejectionReason} onChange={(e) => setRejectionReason(e.target.value)} className="adex-input text-xs" />
                  <div className="flex gap-2">
                    <button type="submit" disabled={reviewLoading} className="flex-1 bg-red-600 text-white font-bold py-2 rounded-lg text-xs">Reject</button>
                    <button type="button" onClick={() => handleApproveOp(reviewingOp._id)} disabled={reviewLoading} className="flex-1 adex-btn-primary py-2 text-xs">Approve</button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ADD DRIVER MODAL */}
      {showAddDriverModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-xl border border-neutral-200 p-6 max-w-md w-full space-y-4 shadow-xl">
            <div className="flex justify-between items-center pb-2 border-b border-neutral-100">
              <h3 className="text-base font-bold text-neutral-950 font-mono uppercase tracking-wider">Add New Driver</h3>
              <button onClick={() => setShowAddDriverModal(false)} className="p-1 hover:bg-neutral-100 rounded">
                <X className="w-4 h-4 text-neutral-500" />
              </button>
            </div>
            <form onSubmit={handleCreateDriver} className="space-y-4">
              <div>
                <label className="adex-label">Full Name</label>
                <input
                  type="text"
                  required
                  value={newDriverName}
                  onChange={(e) => setNewDriverName(e.target.value)}
                  className="adex-input text-xs"
                  placeholder="John Doe"
                />
              </div>
              <div>
                <label className="adex-label">Email Address</label>
                <input
                  type="email"
                  required
                  value={newDriverEmail}
                  onChange={(e) => setNewDriverEmail(e.target.value)}
                  className="adex-input text-xs"
                  placeholder="johndoe@example.com"
                />
              </div>
              <div>
                <label className="adex-label">Phone Number</label>
                <input
                  type="tel"
                  required
                  value={newDriverPhone}
                  onChange={(e) => setNewDriverPhone(e.target.value)}
                  className="adex-input text-xs"
                  placeholder="+234..."
                />
              </div>
              <div>
                <label className="adex-label">Vehicle Plate Number</label>
                <input
                  type="text"
                  required
                  value={newDriverVehicle}
                  onChange={(e) => setNewDriverVehicle(e.target.value)}
                  className="adex-input text-xs"
                  placeholder="LAG-123-ABC"
                />
              </div>
              <div>
                <label className="adex-label">Driver Code</label>
                <input
                  type="text"
                  required
                  value={newDriverCode}
                  onChange={(e) => setNewDriverCode(e.target.value)}
                  className="adex-input text-xs"
                  placeholder="DRV-001"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => setShowAddDriverModal(false)}
                  className="adex-btn-secondary py-2 px-3 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createDriverLoading}
                  className="adex-btn-primary py-2 px-4 text-xs font-semibold"
                >
                  {createDriverLoading ? "Registering..." : "Add Driver"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT DRIVER MODAL */}
      {editingDriver && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-xl border border-neutral-200 p-6 max-w-md w-full space-y-4 shadow-xl">
            <div className="flex justify-between items-center pb-2 border-b border-neutral-100">
              <h3 className="text-base font-bold text-neutral-950 font-mono uppercase tracking-wider">Edit Driver Details</h3>
              <button onClick={() => setEditingDriver(null)} className="p-1 hover:bg-neutral-100 rounded">
                <X className="w-4 h-4 text-neutral-550" />
              </button>
            </div>
            <form onSubmit={handleUpdateDriver} className="space-y-4">
              <div>
                <label className="adex-label">Full Name</label>
                <input
                  type="text"
                  required
                  value={editDriverName}
                  onChange={(e) => setEditDriverName(e.target.value)}
                  className="adex-input text-xs"
                />
              </div>
              <div>
                <label className="adex-label">Phone Number</label>
                <input
                  type="tel"
                  required
                  value={editDriverPhone}
                  onChange={(e) => setEditDriverPhone(e.target.value)}
                  className="adex-input text-xs"
                />
              </div>
              <div>
                <label className="adex-label">Vehicle Plate Number</label>
                <input
                  type="text"
                  required
                  value={editDriverVehicle}
                  onChange={(e) => setEditDriverVehicle(e.target.value)}
                  className="adex-input text-xs"
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="editDriverActive"
                  checked={editDriverActive}
                  onChange={(e) => setEditDriverActive(e.target.checked)}
                  className="rounded border-neutral-300 text-black focus:ring-black"
                />
                <label htmlFor="editDriverActive" className="text-xs font-semibold text-neutral-700">Profile Active Status</label>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => setEditingDriver(null)}
                  className="adex-btn-secondary py-2 px-3 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="adex-btn-primary py-2 px-4 text-xs font-semibold"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD VEHICLE MODAL */}
      {showAddVehicleModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-xl border border-neutral-200 p-6 max-w-md w-full space-y-4 shadow-xl">
            <div className="flex justify-between items-center pb-2 border-b border-neutral-100">
              <h3 className="text-base font-bold text-neutral-950 font-mono uppercase tracking-wider">Add New Vehicle</h3>
              <button onClick={() => setShowAddVehicleModal(false)} className="p-1 hover:bg-neutral-100 rounded">
                <X className="w-4 h-4 text-neutral-550" />
              </button>
            </div>
            <form onSubmit={handleCreateVehicle} className="space-y-4">
              <div>
                <label className="adex-label">Plate Number</label>
                <input
                  type="text"
                  required
                  value={newVehicleNumber}
                  onChange={(e) => setNewVehicleNumber(e.target.value)}
                  className="adex-input text-xs"
                  placeholder="LAG-123-XYZ"
                />
              </div>
              <div>
                <label className="adex-label">Vehicle Model</label>
                <input
                  type="text"
                  required
                  value={newVehicleModel}
                  onChange={(e) => setNewVehicleModel(e.target.value)}
                  className="adex-input text-xs"
                  placeholder="Toyota Corolla 2018"
                />
              </div>
              <div>
                <label className="adex-label">Vehicle Type</label>
                <select
                  value={newVehicleType}
                  onChange={(e) => setNewVehicleType(e.target.value)}
                  className="adex-input text-xs bg-white"
                >
                  <option value="Sedan">Sedan</option>
                  <option value="SUV">SUV</option>
                  <option value="Hatchback">Hatchback</option>
                  <option value="Van">Van</option>
                </select>
              </div>
              <div>
                <label className="adex-label">Assigned Driver</label>
                <select
                  value={newVehicleDriverId}
                  onChange={(e) => setNewVehicleDriverId(e.target.value)}
                  className="adex-input text-xs bg-white"
                >
                  <option value="">Unassigned</option>
                  {availDrivers.map(d => (
                    <option key={d._id} value={d._id}>{d.fullName} ({d.driverCode})</option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => setShowAddVehicleModal(false)}
                  className="adex-btn-secondary py-2 px-3 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createVehicleLoading}
                  className="adex-btn-primary py-2 px-4 text-xs font-semibold"
                >
                  {createVehicleLoading ? "Adding..." : "Add Vehicle"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT VEHICLE MODAL */}
      {editingVehicle && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-xl border border-neutral-200 p-6 max-w-md w-full space-y-4 shadow-xl">
            <div className="flex justify-between items-center pb-2 border-b border-neutral-100">
              <h3 className="text-base font-bold text-neutral-950 font-mono uppercase tracking-wider">Edit Vehicle Details</h3>
              <button onClick={() => setEditingVehicle(null)} className="p-1 hover:bg-neutral-100 rounded">
                <X className="w-4 h-4 text-neutral-550" />
              </button>
            </div>
            <form onSubmit={handleUpdateVehicle} className="space-y-4">
              <div>
                <label className="adex-label">Plate Number</label>
                <input
                  type="text"
                  required
                  value={editVehicleNumber}
                  onChange={(e) => setEditVehicleNumber(e.target.value)}
                  className="adex-input text-xs"
                />
              </div>
              <div>
                <label className="adex-label">Vehicle Model</label>
                <input
                  type="text"
                  required
                  value={editVehicleModel}
                  onChange={(e) => setEditVehicleModel(e.target.value)}
                  className="adex-input text-xs"
                />
              </div>
              <div>
                <label className="adex-label">Vehicle Type</label>
                <select
                  value={editVehicleType}
                  onChange={(e) => setEditVehicleType(e.target.value)}
                  className="adex-input text-xs bg-white"
                >
                  <option value="Sedan">Sedan</option>
                  <option value="SUV">SUV</option>
                  <option value="Hatchback">Hatchback</option>
                  <option value="Van">Van</option>
                </select>
              </div>
              <div>
                <label className="adex-label">Assigned Driver</label>
                <select
                  value={editVehicleDriverId}
                  onChange={(e) => setEditVehicleDriverId(e.target.value)}
                  className="adex-input text-xs bg-white"
                >
                  <option value="">Unassigned</option>
                  {availDrivers.map(d => (
                    <option key={d._id} value={d._id}>{d.fullName} ({d.driverCode})</option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="editVehicleActive"
                  checked={editVehicleActive}
                  onChange={(e) => setEditVehicleActive(e.target.checked)}
                  className="rounded border-neutral-300 text-black focus:ring-black"
                />
                <label htmlFor="editVehicleActive" className="text-xs font-semibold text-neutral-700">Vehicle Active Status</label>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => setEditingVehicle(null)}
                  className="adex-btn-secondary py-2 px-3 text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="adex-btn-primary py-2 px-4 text-xs font-semibold"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
