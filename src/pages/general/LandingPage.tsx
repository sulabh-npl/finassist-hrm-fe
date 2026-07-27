import { useEffect, useState, useCallback } from "react";
import {
    FiArrowRight,
    FiBarChart2,
    FiCheckCircle,
    FiCreditCard,
    FiFileText,
    FiGlobe,
    FiLayers,
    FiMenu,
    FiRepeat,
    FiSettings,
    FiShield,
    FiShoppingBag,
    FiTrendingUp,
    FiUsers,
    FiX,
} from "react-icons/fi";
import { MdOutlineInventory2, MdOutlinePointOfSale } from "react-icons/md";
import { LuFactory, LuReceipt } from "react-icons/lu";
import { BsCashCoin } from "react-icons/bs";
import dashboard from "@/assets/images/image.png";
import { useAuth } from "@/providers/auth-provider";
import { Link } from "react-router-dom";

const Homepage = () => {
    const [isScrolled, setIsScrolled] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    const { user } = useAuth();

    useEffect(() => {
        const handleScroll = () => setIsScrolled(window.scrollY > 20);
        window.addEventListener("scroll", handleScroll);
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    const scrollToSection = useCallback((e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
        e.preventDefault();
        const element = document.getElementById(id);
        if (element) {
            element.scrollIntoView({ behavior: "smooth", block: "start" });
        }
    }, []);

    const usdRate = 130;
    const formatरु = (amount: number) => `रु  ${amount.toLocaleString("en-IN")}`;
    const formatUsd = (amount: number) => `USD ${Math.ceil(amount / usdRate).toFixed(2)}`;

    const highlights = [
        {
            title: "Orders that settle fast",
            desc: "Create buy and sell orders, track payment status, and keep every settlement tied to a real account.",
            icon: <FiShoppingBag className="h-5 w-5" />,
            tone: "bg-amber-50 text-amber-900 border-amber-200",
        },
        {
            title: "Inventory and catalog",
            desc: "Categories, variants, and image uploads keep product data clean from setup to sale.",
            icon: <MdOutlineInventory2 className="h-5 w-5" />,
            tone: "bg-emerald-50 text-emerald-900 border-emerald-200",
        },
        {
            title: "Reports in one click",
            desc: "Dashboard insights, POS reports, and PDF/Excel exports for every team.",
            icon: <FiBarChart2 className="h-5 w-5" />,
            tone: "bg-sky-50 text-sky-900 border-sky-200",
        },
    ];

    const moduleGroups = [
        {
            title: "Orders and POS",
            description:
                "Run wholesale or retail flows with payment tracking, refunds, and POS register reporting.",
            icon: <MdOutlinePointOfSale className="h-6 w-6" />,
            border: "border-amber-200",
            accent: "bg-amber-50",
            items: [
                "Buy orders, sell orders, and single order view",
                "Payment selector, balance summary, and order adjustments",
                "POS registers with transaction history and reports",
                "Refunds, add-payment flows, and POS summaries",
            ],
        },
        {
            title: "Accounts and Transactions",
            description:
                "Every movement is mapped to a real account type with VAT visibility built in.",
            icon: <BsCashCoin className="h-6 w-6" />,
            border: "border-emerald-200",
            accent: "bg-emerald-50",
            items: [
                "Bank, bank OD, cash counter, and cheque accounts",
                "All transactions with buy/sell split views",
                "VAT tracking and linked order references",
                "Manual transaction entry with account-level details",
            ],
        },
        {
            title: "Expenses and Income",
            description:
                "Track operating cash flow with recurring entries and category-aware reporting.",
            icon: <FiCreditCard className="h-6 w-6" />,
            border: "border-orange-200",
            accent: "bg-orange-50",
            items: [
                "Expense entries with clean categorization",
                "Income capture alongside operational sales",
                "Recurring transactions for fixed schedules",
                "Net income/expense reporting in dashboards",
            ],
        },
        {
            title: "Products and Catalog",
            description: "Build product lines once and reuse them across orders, POS, and reports.",
            icon: <MdOutlineInventory2 className="h-6 w-6" />,
            border: "border-teal-200",
            accent: "bg-teal-50",
            items: [
                "Category management and product creation",
                "Variants, options, and gallery image uploads",
                "Single product pages with summary views",
                "Publish-ready product media assets",
            ],
        },
        {
            title: "Entities and Parties",
            description:
                "Maintain a full directory of customers, suppliers, and vendors with clean profiles.",
            icon: <FiUsers className="h-6 w-6" />,
            border: "border-indigo-200",
            accent: "bg-indigo-50",
            items: [
                "Entity directory for customers and suppliers",
                "Single-entity detail pages with history",
                "Order linkage for every party",
                "Fast lookup during POS and order entry",
            ],
        },
        {
            title: "Reporting and Exports",
            description:
                "Use finance-grade reporting, then export to PDF or Excel with one action.",
            icon: <FiFileText className="h-6 w-6" />,
            border: "border-sky-200",
            accent: "bg-sky-50",
            items: [
                "Business report with revenue, cost, and profit",
                "Payment analysis and daily breakdowns",
                "Top products and top customers ranking",
                "PDF/Excel export and POS reports",
            ],
        },
        {
            title: "Manufacturing",
            description: "Plan and track production runs alongside financial data.",
            icon: <LuFactory className="h-6 w-6" />,
            border: "border-lime-200",
            accent: "bg-lime-50",
            items: [
                "Manufacturing orders list and detail view",
                "Create new production runs in one flow",
                "Tie production data back to orders",
                "Keep inventory, cost, and output aligned",
            ],
        },
        {
            title: "Website Manager",
            description: "Own your public presence with built-in content management.",
            icon: <FiGlobe className="h-6 w-6" />,
            border: "border-rose-200",
            accent: "bg-rose-50",
            items: [
                "Blog creation and publishing tools",
                "Gallery management for brand assets",
                "Website category curation",
                "Content workflows aligned with products",
            ],
        },
        {
            title: "Admin, Roles, and Access",
            description: "Control every workspace with roles, invites, and verified access.",
            icon: <FiShield className="h-6 w-6" />,
            border: "border-stone-200",
            accent: "bg-stone-50",
            items: [
                "Organization profile settings and branding",
                "Users, roles, and permission guardrails",
                "Invites, org switching, and profile management",
                "Login, registration, and email verification flows",
            ],
        },
    ];

    const workflow = [
        {
            title: "Create your organization",
            desc: "Set up org info, connect admins, and invite your first team.",
            icon: <FiLayers className="h-5 w-5" />,
            tone: "bg-amber-100 text-amber-900",
        },
        {
            title: "Build the catalog",
            desc: "Add categories, products, variants, and photos in one flow.",
            icon: <MdOutlineInventory2 className="h-5 w-5" />,
            tone: "bg-emerald-100 text-emerald-900",
        },
        {
            title: "Connect parties",
            desc: "Register suppliers and customers with clean entity records.",
            icon: <FiUsers className="h-5 w-5" />,
            tone: "bg-sky-100 text-sky-900",
        },
        {
            title: "Run operations",
            desc: "Process buy/sell orders, POS sales, and manufacturing runs.",
            icon: <FiShoppingBag className="h-5 w-5" />,
            tone: "bg-orange-100 text-orange-900",
        },
        {
            title: "Track every rupee",
            desc: "Accounts, VAT, expenses, and recurring entries stay aligned.",
            icon: <BsCashCoin className="h-5 w-5" />,
            tone: "bg-lime-100 text-lime-900",
        },
        {
            title: "Export and present",
            desc: "Share PDF or Excel reports with finance or leadership.",
            icon: <LuReceipt className="h-5 w-5" />,
            tone: "bg-stone-100 text-stone-900",
        },
    ];

    const formatMonthly = (amount: number) =>
        `${formatरु(amount)} per month (${formatUsd(amount)})`;
    const formatOneTime = (amount: number) => `${formatरु(amount)} one time (${formatUsd(amount)})`;

    const pricingPlans = [
        {
            id: "base",
            name: "Base",
            volume: "Low Volume",
            price: 1000,
            bestFor: "Startups & Micro-biz",
            trial: "7-Day Full Access",
            highlight: false,
            limits: ["Transactions: 5000 per month", "Products: 150", "Teams: 5"],
        },
        {
            id: "frequent",
            name: "Frequent",
            volume: "Mid-Size",
            price: 1500,
            bestFor: "Growing SMBs",
            trial: "7-Day Full Access",
            highlight: false,
            limits: ["Transactions: Unlimited", "Products: 500", "Teams: 25"],
        },
        {
            id: "unlimited",
            name: "Unlimited",
            volume: "Enterprise",
            price: 4000,
            bestFor: "High-Volume Business",
            trial: "7-Day Full Access",
            highlight: true,
            limits: ["Transactions: Unlimited", "Products: Unlimited", "Teams: Unlimited"],
        },
    ];

    const pricingRows = [
        { label: "Dashboard", base: "Included", frequent: "Included", unlimited: "Included" },
        { label: "Report", base: "Included", frequent: "Included", unlimited: "Included" },
        {
            label: "Transactions",
            base: "5000 per month",
            frequent: "Unlimited",
            unlimited: "Unlimited",
        },
        { label: "Products", base: "150", frequent: "500", unlimited: "Unlimited" },
        { label: "Category", base: "20", frequent: "50", unlimited: "Unlimited" },
        { label: "Entity", base: "15", frequent: "30", unlimited: "Unlimited" },
        { label: "Account", base: "5", frequent: "20", unlimited: "Unlimited" },
        { label: "Teams", base: "5", frequent: "25", unlimited: "Unlimited" },
        { label: "Roles", base: "2", frequent: "5", unlimited: "Unlimited" },
        {
            label: "Best For",
            base: "Startups & Micro-biz",
            frequent: "Growing SMBs",
            unlimited: "High-Volume Business",
        },
        {
            label: "Trial",
            base: "7-Day Full Access",
            frequent: "7-Day Full Access",
            unlimited: "7-Day Full Access",
        },
    ];

    const pricingAddons = [
        { module: "POS", price: 250, cadence: "monthly", included: true },
        { module: "Income & Expense", price: 500, cadence: "monthly", included: true },
        { module: "Catalog", price: 500, cadence: "monthly", included: true },
        { module: "Manufacturing", price: 500, cadence: "monthly", included: true },
        { module: "Website Design", price: 10000, cadence: "one-time", included: false },
        { module: "Website Module", price: 200, cadence: "monthly", included: true },
    ];

    const trustPoints = [
        {
            title: "Role-aware security",
            desc: "Granular roles protect sensitive finance data while keeping teams fast.",
            icon: <FiShield className="h-5 w-5" />,
        },
        {
            title: "Operational analytics",
            desc: "Payment analysis, top products, and daily breakdowns stay export-ready.",
            icon: <FiTrendingUp className="h-5 w-5" />,
        },
        {
            title: "Lifecycle management",
            desc: "From invites to email verification and password resets, access stays clean.",
            icon: <FiRepeat className="h-5 w-5" />,
        },
        {
            title: "Configurable workspace",
            desc: "Organization profiles and settings live alongside the core ledger.",
            icon: <FiSettings className="h-5 w-5" />,
        },
    ];

    return (
        <>
            <div className="finassist-home min-h-screen text-[#1a1b1f]">
                <style>{`
                @import url('https://fonts.googleapis.com/css2?family=Fraunces:wght@600;700&family=Space+Grotesk:wght@400;500;600;700&display=swap');
                .finassist-home {
                    --sand: #f7f1e7;
                    --ink: #1a1b1f;
                    --teal: #0f766e;
                    --navy: #1f2a44;
                    --amber: #f59e0b;
                    --clay: #c2410c;
                    --leaf: #3f6212;
                    --mist: #eef2f1;
                    background: var(--sand);
                    color: var(--ink);
                    font-family: 'Space Grotesk', 'Segoe UI', sans-serif;
                }
                .finassist-home .font-display {
                    font-family: 'Fraunces', 'Times New Roman', serif;
                }
                .grain::before {
                    content: '';
                    position: absolute;
                    inset: 0;
                    background-image: url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" stitchTiles="stitch"/></filter><rect width="120" height="120" filter="url(%23n)" opacity="0.04"/></svg>');
                    pointer-events: none;
                }
                .anim-rise {
                    animation: rise 0.9s ease both;
                }
                .anim-float {
                    animation: float 6s ease-in-out infinite;
                }
                @keyframes rise {
                    from { opacity: 0; transform: translateY(18px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                @keyframes float {
                    0%, 100% { transform: translateY(0); }
                    50% { transform: translateY(-10px); }
                }
            `}</style>

                <div className="relative overflow-hidden">
                    <div className="absolute inset-0">
                        <div className="absolute -top-24 -left-32 h-96 w-96 rounded-full bg-[#0f766e]/10" />
                        <div className="absolute top-1/3 -right-24 h-[420px] w-[420px] rounded-full bg-[#f59e0b]/12" />
                        <div className="absolute bottom-0 left-1/2 h-80 w-[640px] -translate-x-1/2 rounded-[999px] bg-[#c2410c]/10" />
                    </div>

                    <nav
                        className={`fixed top-0 z-50 w-full transition-all ${
                            isScrolled
                                ? "bg-[#f7f1e7]/90 backdrop-blur border-b border-black/10"
                                : "bg-transparent"
                        }`}
                    >
                        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
                            <a href="/" className="flex items-center gap-3">
                                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#1f2a44] text-white shadow-lg">
                                    <FiLayers className="h-5 w-5" />
                                </div>
                                <span className="text-lg font-semibold tracking-tight">
                                    FinAssist
                                </span>
                            </a>

                            <div className="hidden items-center gap-10 text-sm font-medium md:flex">
                                <a
                                    onClick={(e) => scrollToSection(e, "features")}
                                    href="#features"
                                    className="hover:text-[#0f766e]"
                                >
                                    Features
                                </a>
                                <a
                                    onClick={(e) => scrollToSection(e, "modules")}
                                    href="#modules"
                                    className="hover:text-[#0f766e]"
                                >
                                    Modules
                                </a>
                                <a
                                    onClick={(e) => scrollToSection(e, "pricing")}
                                    href="#pricing"
                                    className="hover:text-[#0f766e]"
                                >
                                    Pricing
                                </a>
                                <a
                                    onClick={(e) => scrollToSection(e, "reports")}
                                    href="#reports"
                                    className="hover:text-[#0f766e]"
                                >
                                    Reports
                                </a>
                                <a
                                    onClick={(e) => scrollToSection(e, "security")}
                                    href="#security"
                                    className="hover:text-[#0f766e]"
                                >
                                    Security
                                </a>
                            </div>

                            {user ? (
                                <div className="hidden items-center gap-3 md:flex">
                                    <Link
                                        to={
                                            user.defaultProjectId
                                                ? `/dash/projects/${user.defaultProjectId}/`
                                                : "/dash"
                                        }
                                        className="inline-flex items-center gap-2 rounded-full bg-[#1f2a44] px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-black/10 hover:bg-[#0f766e]"
                                    >
                                        Go to Dashboard
                                        <FiArrowRight />
                                    </Link>
                                </div>
                            ) : (
                                <div className="hidden items-center gap-3 md:flex">
                                    <Link
                                        to="/auth/login"
                                        className="text-sm font-medium text-[#1f2a44] hover:text-[#0f766e]"
                                    >
                                        Sign in
                                    </Link>
                                    <Link
                                        to="/auth/register"
                                        className="inline-flex items-center gap-2 rounded-full bg-[#1f2a44] px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-black/10 hover:bg-[#0f766e]"
                                    >
                                        Start free
                                        <FiArrowRight />
                                    </Link>
                                </div>
                            )}

                            <button
                                className="md:hidden"
                                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                                aria-label="Toggle menu"
                            >
                                {mobileMenuOpen ? <FiX size={24} /> : <FiMenu size={24} />}
                            </button>
                        </div>

                        {mobileMenuOpen && (
                            <div className="border-t border-black/10 bg-[#f7f1e7]/95 backdrop-blur md:hidden">
                                <div className="flex flex-col gap-4 px-6 py-6 text-sm font-medium">
                                    <a
                                        href="#features"
                                        onClick={(e) => {
                                            scrollToSection(e, "features");
                                            setMobileMenuOpen(false);
                                        }}
                                    >
                                        Features
                                    </a>
                                    <a
                                        href="#modules"
                                        onClick={(e) => {
                                            scrollToSection(e, "modules");
                                            setMobileMenuOpen(false);
                                        }}
                                    >
                                        Modules
                                    </a>
                                    <a
                                        href="#pricing"
                                        onClick={(e) => {
                                            scrollToSection(e, "pricing");
                                            setMobileMenuOpen(false);
                                        }}
                                    >
                                        Pricing
                                    </a>
                                    <a
                                        href="#reports"
                                        onClick={(e) => {
                                            scrollToSection(e, "reports");
                                            setMobileMenuOpen(false);
                                        }}
                                    >
                                        Reports
                                    </a>
                                    <a
                                        href="#security"
                                        onClick={(e) => {
                                            scrollToSection(e, "security");
                                            setMobileMenuOpen(false);
                                        }}
                                    >
                                        Security
                                    </a>
                                    {user ? (
                                        <Link
                                            to={
                                                user.defaultProjectId
                                                    ? `/dash/projects/${user.defaultProjectId}/`
                                                    : "/dash"
                                            }
                                            className="inline-flex items-center justify-between rounded-full bg-[#1f2a44] px-4 py-2 text-white hover:bg-[#0f766e] transition-colors"
                                            onClick={() => setMobileMenuOpen(false)}
                                        >
                                            Go to Dashboard
                                            <FiArrowRight />
                                        </Link>
                                    ) : (
                                        <>
                                            <Link
                                                to="/auth/login"
                                                className="hover:text-[#0f766e] transition-colors"
                                                onClick={() => setMobileMenuOpen(false)}
                                            >
                                                Sign in
                                            </Link>
                                            <Link
                                                to="/auth/register"
                                                className="inline-flex items-center justify-between rounded-full bg-[#1f2a44] px-4 py-2 text-white hover:bg-[#0f766e] transition-colors"
                                                onClick={() => setMobileMenuOpen(false)}
                                            >
                                                Start free
                                                <FiArrowRight />
                                            </Link>
                                        </>
                                    )}
                                </div>
                            </div>
                        )}
                    </nav>

                    <section className="grain relative pt-32 lg:pt-40">
                        <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 pb-20 lg:grid-cols-[1.1fr_0.9fr]">
                            <div>
                                <div className="inline-flex items-center gap-2 rounded-full border border-black/10 bg-white/70 px-4 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-[#1f2a44]">
                                    Unified finance, retail, and manufacturing
                                </div>
                                <h1 className="font-display mt-6 text-4xl font-semibold leading-tight text-[#1f2a44] md:text-6xl">
                                    The operating system for every order, account, and report.
                                </h1>
                                <p className="mt-6 max-w-xl text-base leading-relaxed text-[#3d465d] md:text-lg">
                                    FinAssist connects accounts, inventory, POS, manufacturing, and
                                    web content inside a single workspace. Track buy and sell
                                    orders, run registers, manage products, and ship executive
                                    reports without juggling tools.
                                </p>

                                <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                                    {user ? (
                                        <Link
                                            to={
                                                user.defaultProjectId
                                                    ? `/dash/projects/${user.defaultProjectId}/`
                                                    : "/dash"
                                            }
                                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1f2a44] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-black/15 hover:bg-[#0f766e]"
                                        >
                                            Go to Dashboard
                                            <FiArrowRight />
                                        </Link>
                                    ) : (
                                        <>
                                            <Link
                                                to="/auth/login"
                                                className="text-sm font-medium text-[#1f2a44] hover:text-[#0f766e]"
                                            >
                                                Sign in
                                            </Link>
                                            <Link
                                                to="/auth/register"
                                                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1f2a44] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-black/15 hover:bg-[#0f766e]"
                                            >
                                                Start free
                                                <FiArrowRight />
                                            </Link>
                                        </>
                                    )}
                                </div>

                                <div className="mt-10 grid gap-3 sm:grid-cols-3">
                                    {highlights.map((item, index) => (
                                        <div
                                            key={item.title}
                                            className={`anim-rise rounded-2xl border px-4 py-4 text-sm shadow-sm ${item.tone}`}
                                            style={{ animationDelay: `${index * 120}ms` }}
                                        >
                                            <div className="mb-3 flex items-center justify-between">
                                                <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/70">
                                                    {item.icon}
                                                </span>
                                            </div>
                                            <h3 className="font-semibold text-sm">{item.title}</h3>
                                            <p className="mt-2 text-xs leading-relaxed text-black/70">
                                                {item.desc}
                                            </p>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="relative">
                                <div className="absolute -left-8 top-8 h-24 w-24 rounded-3xl bg-[#0f766e] opacity-20" />
                                <div className="absolute -bottom-6 right-6 h-16 w-40 rounded-full bg-[#c2410c] opacity-10" />
                                <div className="anim-float relative overflow-hidden rounded-[28px] border border-black/10 bg-white shadow-[0_25px_80px_rgba(15,23,42,0.15)]">
                                    <img
                                        src={dashboard}
                                        alt="FinAssist dashboard preview"
                                        className="h-full w-full object-cover"
                                    />
                                </div>
                                <div className="absolute -bottom-6 left-6 rounded-2xl border border-black/10 bg-white px-5 py-3 shadow-lg">
                                    <p className="text-xs font-semibold uppercase tracking-widest text-[#0f766e]">
                                        Live KPI stream
                                    </p>
                                    <p className="mt-1 text-lg font-semibold text-[#1f2a44]">
                                        Orders, cash, and VAT synced
                                    </p>
                                </div>
                            </div>
                        </div>
                    </section>
                </div>

                <section id="features" className="relative py-20">
                    <div className="mx-auto max-w-7xl px-6">
                        <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:items-center">
                            <div>
                                <h2 className="font-display text-3xl font-semibold text-[#1f2a44] md:text-4xl">
                                    Everything you do is connected to the ledger.
                                </h2>
                                <p className="mt-4 text-base text-[#3d465d]">
                                    FinAssist was built for teams who run complex operations:
                                    wholesale orders, retail POS, manufacturing lines, and web
                                    content that must match inventory. Every action resolves back to
                                    an account, a party, or a product.
                                </p>
                            </div>
                            <div className="grid gap-4 sm:grid-cols-2">
                                {[
                                    {
                                        title: "Multi-account backbone",
                                        desc: "Bank, OD, cash, and cheque accounts stay balanced.",
                                    },
                                    {
                                        title: "Entity-aware orders",
                                        desc: "Every order and transaction ties to a supplier or customer.",
                                    },
                                    {
                                        title: "POS with audit trail",
                                        desc: "Register sessions and POS reports keep the floor accountable.",
                                    },
                                    {
                                        title: "Report-ready exports",
                                        desc: "Share profit, sales, and payment analysis instantly.",
                                    },
                                ].map((item, index) => (
                                    <div
                                        key={item.title}
                                        className="anim-rise rounded-2xl border border-black/10 bg-white/70 px-5 py-4 text-sm"
                                        style={{ animationDelay: `${index * 140}ms` }}
                                    >
                                        <h3 className="font-semibold text-[#1f2a44]">
                                            {item.title}
                                        </h3>
                                        <p className="mt-2 text-xs text-[#3d465d]">{item.desc}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </section>

                <section className="relative py-20">
                    <div className="mx-auto max-w-7xl px-6">
                        <div className="rounded-[32px] border border-black/10 bg-white/80 p-10 shadow-sm">
                            <div className="grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#0f766e]">
                                        Highlight
                                    </p>
                                    <h2 className="font-display mt-4 text-3xl font-semibold text-[#1f2a44] md:text-4xl">
                                        No disputes on credit. Accountability on top.
                                    </h2>
                                    <p className="mt-4 text-sm text-[#3d465d]">
                                        FinAssist lets you generate a custom link for every entity.
                                        The counterparty access it with password given. If any
                                        record looks doubtful, both sides can clarify it immediately
                                        while the context is fresh, instead of waiting a month for
                                        settlement.
                                    </p>
                                    <div className="mt-6 flex flex-wrap gap-3 text-xs text-[#1f2a44]">
                                        {[
                                            "Public link per entity",
                                            "Password-protected access",
                                            "Shared ledger logs",
                                            "Resolve doubts in real time",
                                        ].map((item) => (
                                            <span
                                                key={item}
                                                className="rounded-full border border-black/10 bg-white px-4 py-2 font-semibold"
                                            >
                                                {item}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                                <div className="rounded-3xl border border-black/10 bg-[#fef6e8] p-8">
                                    <h3 className="text-lg font-semibold text-[#1f2a44]">
                                        How it works
                                    </h3>
                                    <div className="mt-4 space-y-3 text-sm text-[#1f2a44]">
                                        {[
                                            "Share the entity link with secure password.",
                                            "The entity reviews their own order and payment history.",
                                            "Both parties confirm entries before settlement.",
                                            "No disputes when giving or taking credit.",
                                        ].map((item) => (
                                            <div key={item} className="flex items-start gap-2">
                                                <FiCheckCircle className="mt-0.5 h-4 w-4 text-[#0f766e]" />
                                                {item}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                <section id="modules" className="relative py-20">
                    <div className="mx-auto max-w-7xl px-6">
                        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#0f766e]">
                                    Modules
                                </p>
                                <h2 className="font-display mt-3 text-3xl font-semibold text-[#1f2a44] md:text-4xl">
                                    A complete operating stack
                                </h2>
                            </div>
                            <p className="max-w-xl text-sm text-[#3d465d]">
                                Each module is live inside the application today. Use what you need,
                                expand as you grow, and keep every team in the same workspace.
                            </p>
                        </div>

                        <div className="mt-10 grid gap-6 lg:grid-cols-3">
                            {moduleGroups.map((group, index) => (
                                <div
                                    key={group.title}
                                    className={`anim-rise rounded-3xl border ${group.border} bg-white/80 p-6 shadow-sm`}
                                    style={{ animationDelay: `${index * 80}ms` }}
                                >
                                    <div className={`inline-flex rounded-2xl ${group.accent} p-3`}>
                                        {group.icon}
                                    </div>
                                    <h3 className="mt-4 text-lg font-semibold text-[#1f2a44]">
                                        {group.title}
                                    </h3>
                                    <p className="mt-2 text-sm text-[#3d465d]">
                                        {group.description}
                                    </p>
                                    <ul className="mt-4 space-y-2 text-xs text-[#3d465d]">
                                        {group.items.map((item) => (
                                            <li key={item} className="flex items-start gap-2">
                                                <FiCheckCircle className="mt-0.5 h-4 w-4 text-[#0f766e]" />
                                                <span>{item}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                <section id="pricing" className="relative py-20">
                    <div className="absolute inset-0 pointer-events-none">
                        <div className="absolute -top-10 right-12 h-28 w-28 rounded-3xl border border-black/10 bg-white/70" />
                        <div className="absolute bottom-6 left-10 h-16 w-52 rounded-full border border-black/10 bg-white/70" />
                    </div>
                    <div className="relative mx-auto max-w-7xl px-6">
                        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#0f766e]">
                                    Pricing
                                </p>
                                <h2 className="font-display mt-3 text-3xl font-semibold text-[#1f2a44] md:text-4xl">
                                    Plans built for real operational volume
                                </h2>
                            </div>
                            <p className="max-w-xl text-sm text-[#3d465d]">
                                Every plan includes the core ledger, dashboard, and reporting.
                                Choose the volume that matches your catalog, transaction load, and
                                team size.
                            </p>
                        </div>
                        <p className="mt-4 text-xs text-[#3d465d]">
                            Prices shown in रु . USD estimates use रु 130 = 1 USD.
                        </p>

                        <div className="mt-8 grid gap-6 md:grid-cols-3">
                            {pricingPlans.map((plan, index) => (
                                <div
                                    key={plan.id}
                                    className={`anim-rise relative rounded-3xl border p-6 shadow-sm transition-transform hover:-translate-y-1 ${
                                        plan.highlight
                                            ? "border-[#1f2a44] bg-[#fef6e8]"
                                            : "border-black/10 bg-white/80"
                                    }`}
                                    style={{ animationDelay: `${index * 120}ms` }}
                                >
                                    {plan.highlight && (
                                        <span className="absolute -top-3 left-6 rounded-full bg-[#1f2a44] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-white">
                                            Most selected
                                        </span>
                                    )}
                                    <div className="flex items-start justify-between gap-4">
                                        <div>
                                            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#3d465d]">
                                                {plan.volume}
                                            </p>
                                            <h3 className="mt-2 text-xl font-semibold text-[#1f2a44]">
                                                {plan.name}
                                            </h3>
                                        </div>
                                        <div className="rounded-full border border-black/10 bg-white px-3 py-1 text-[11px] font-semibold text-[#1f2a44]">
                                            {formatरु(plan.price)} per month
                                        </div>
                                    </div>
                                    <div className="mt-4">
                                        <p className="text-3xl font-semibold text-[#1f2a44]">
                                            {formatरु(plan.price)}
                                        </p>
                                        <p className="text-xs text-[#3d465d]">
                                            per month ({formatUsd(plan.price)})
                                        </p>
                                    </div>
                                    <div className="mt-4 rounded-2xl border border-black/10 bg-white px-4 py-3 text-xs text-[#3d465d]">
                                        <p>
                                            <span className="font-semibold text-[#1f2a44]">
                                                Best for:
                                            </span>{" "}
                                            {plan.bestFor}
                                        </p>
                                        <p className="mt-2">
                                            <span className="font-semibold text-[#1f2a44]">
                                                Trial:
                                            </span>{" "}
                                            {plan.trial}
                                        </p>
                                    </div>
                                    <ul className="mt-4 space-y-2 text-xs text-[#3d465d]">
                                        {plan.limits.map((item) => (
                                            <li key={item} className="flex items-start gap-2">
                                                <FiCheckCircle className="mt-0.5 h-4 w-4 text-[#0f766e]" />
                                                {item}
                                            </li>
                                        ))}
                                    </ul>
                                    <a
                                        href="/auth/register"
                                        className={`mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                                            plan.highlight
                                                ? "bg-[#1f2a44] text-white hover:bg-[#0f766e]"
                                                : "border border-black/10 bg-white text-[#1f2a44] hover:border-[#0f766e]"
                                        }`}
                                    >
                                        Choose {plan.name}
                                        <FiArrowRight />
                                    </a>
                                </div>
                            ))}
                        </div>

                        <div className="mt-10 overflow-x-auto rounded-3xl border border-black/10 bg-white/80 shadow-sm">
                            <table className="min-w-[720px] w-full text-left text-xs md:text-sm">
                                <thead>
                                    <tr className="border-b border-black/10 text-[#3d465d]">
                                        <th className="px-4 py-4 text-xs font-semibold uppercase tracking-[0.25em]">
                                            Feature
                                        </th>
                                        {pricingPlans.map((plan) => (
                                            <th
                                                key={plan.id}
                                                className={`px-4 py-4 align-top ${
                                                    plan.highlight ? "bg-[#fef6e8]" : ""
                                                }`}
                                            >
                                                <div className="flex flex-col gap-1">
                                                    <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#3d465d]">
                                                        {plan.name}
                                                    </span>
                                                    <span className="text-sm font-semibold text-[#1f2a44]">
                                                        {plan.volume}
                                                    </span>
                                                    <span className="text-xs text-[#3d465d]">
                                                        {formatMonthly(plan.price)}
                                                    </span>
                                                </div>
                                            </th>
                                        ))}
                                    </tr>
                                </thead>
                                <tbody>
                                    {pricingRows.map((row) => (
                                        <tr key={row.label} className="border-t border-black/5">
                                            <td className="px-4 py-3 font-semibold text-[#1f2a44]">
                                                {row.label}
                                            </td>
                                            <td className="px-4 py-3 text-[#3d465d]">{row.base}</td>
                                            <td className="px-4 py-3 text-[#3d465d]">
                                                {row.frequent}
                                            </td>
                                            <td className="px-4 py-3 font-semibold text-[#1f2a44] bg-[#fef6e8]">
                                                {row.unlimited}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                        <div className="mt-12 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
                            <div className="rounded-3xl border border-black/10 bg-white/80 p-6 shadow-sm">
                                <div className="flex items-center justify-between">
                                    <h3 className="text-lg font-semibold text-[#1f2a44]">
                                        Add-ons
                                    </h3>
                                    <span className="text-xs font-semibold uppercase tracking-[0.3em] text-[#0f766e]">
                                        Optional modules
                                    </span>
                                </div>
                                <div className="mt-4 overflow-hidden rounded-2xl border border-black/10">
                                    <table className="w-full text-left text-xs md:text-sm">
                                        <thead className="bg-[#f7f1e7]">
                                            <tr className="text-[11px] uppercase tracking-[0.2em] text-[#3d465d]">
                                                <th className="px-4 py-3 font-semibold">Module</th>
                                                <th className="px-4 py-3 font-semibold">Price</th>
                                                <th className="px-4 py-3 font-semibold">
                                                    Included in Unlimited
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {pricingAddons.map((addon) => (
                                                <tr
                                                    key={addon.module}
                                                    className="border-t border-black/5"
                                                >
                                                    <td className="px-4 py-3 font-semibold text-[#1f2a44]">
                                                        {addon.module}
                                                    </td>
                                                    <td className="px-4 py-3 text-[#3d465d]">
                                                        {addon.cadence === "monthly"
                                                            ? formatMonthly(addon.price)
                                                            : formatOneTime(addon.price)}
                                                    </td>
                                                    <td className="px-4 py-3 text-[#3d465d]">
                                                        {addon.included ? "TRUE" : "FALSE"}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                            <div className="rounded-3xl border border-black/10 bg-[#fef6e8] p-6 shadow-sm">
                                <h3 className="text-lg font-semibold text-[#1f2a44]">
                                    How teams choose
                                </h3>
                                <p className="mt-3 text-sm text-[#3d465d]">
                                    Start with Base for lean teams, step into Frequent as
                                    transaction volume grows, and move to Unlimited when every
                                    module needs to run together without caps.
                                </p>
                                <div className="mt-6 space-y-3 text-sm text-[#1f2a44]">
                                    {[
                                        "Dashboard and report access included in every plan",
                                        "Unlimited plan includes POS, Income & Expense, Catalog, Manufacturing, and Website Module add-ons",
                                        "Website design is a one-time engagement",
                                    ].map((item) => (
                                        <div key={item} className="flex items-start gap-2">
                                            <FiCheckCircle className="mt-0.5 h-4 w-4 text-[#0f766e]" />
                                            {item}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                <section id="reports" className="relative py-20">
                    <div className="mx-auto max-w-7xl px-6">
                        <div className="grid gap-12 lg:grid-cols-[0.95fr_1.05fr]">
                            <div className="rounded-3xl border border-black/10 bg-white/80 p-8 shadow-sm">
                                <div className="flex items-center gap-3 text-sm font-semibold text-[#0f766e]">
                                    <FiBarChart2 />
                                    Reporting cockpit
                                </div>
                                <h2 className="font-display mt-4 text-3xl font-semibold text-[#1f2a44]">
                                    Explain performance without spreadsheets.
                                </h2>
                                <p className="mt-4 text-sm text-[#3d465d]">
                                    The reporting suite breaks down revenue, cost, gross profit, and
                                    net profit across orders and transactions. Share payment status
                                    analysis, top products, top customers, and daily breakdowns from
                                    the same screen.
                                </p>
                                <div className="mt-6 grid gap-4 sm:grid-cols-2">
                                    {[
                                        "Summary and payment analysis",
                                        "Top products and customers",
                                        "Daily revenue, cost, and profit",
                                        "PDF and Excel exports",
                                    ].map((item) => (
                                        <div
                                            key={item}
                                            className="flex items-center gap-2 rounded-2xl border border-black/10 bg-white px-3 py-2 text-xs"
                                        >
                                            <FiCheckCircle className="h-4 w-4 text-[#0f766e]" />
                                            {item}
                                        </div>
                                    ))}
                                </div>
                                <a
                                    href="/auth/register"
                                    className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#1f2a44] px-5 py-2 text-xs font-semibold text-white hover:bg-[#0f766e]"
                                >
                                    Build a report
                                    <FiArrowRight />
                                </a>
                            </div>
                            <div className="grid gap-6">
                                <div className="rounded-3xl border border-black/10 bg-[#1f2a44] p-8 text-white shadow-sm">
                                    <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#fcd34d]">
                                        Dashboard signals
                                    </p>
                                    <p className="mt-4 text-3xl font-semibold">
                                        Orders + cash + VAT
                                    </p>
                                    <p className="mt-2 text-sm text-white/70">
                                        Real-time dashboard tiles keep operational and finance teams
                                        on the same page.
                                    </p>
                                    <div className="mt-6 grid gap-4 text-xs sm:grid-cols-2">
                                        {[
                                            "Sell/buy order volume",
                                            "Cash position per account",
                                            "Expense and income totals",
                                            "VAT-ready transaction view",
                                        ].map((item) => (
                                            <div
                                                key={item}
                                                className="rounded-2xl bg-white/10 px-4 py-3"
                                            >
                                                {item}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                                <div className="rounded-3xl border border-black/10 bg-white/80 p-8 shadow-sm">
                                    <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#0f766e]">
                                        POS reporting
                                    </p>
                                    <p className="mt-4 text-2xl font-semibold text-[#1f2a44]">
                                        Register-wise performance
                                    </p>
                                    <p className="mt-2 text-sm text-[#3d465d]">
                                        Drill into POS register sessions, transaction lists, and
                                        report exports for every location.
                                    </p>
                                    <div className="mt-5 flex items-center gap-2 text-xs text-[#1f2a44]">
                                        <FiCheckCircle className="h-4 w-4 text-[#0f766e]" />
                                        Export-ready POS reports
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                <section className="relative py-20">
                    <div className="mx-auto max-w-7xl px-6">
                        <div className="rounded-[32px] border border-black/10 bg-white/80 p-10 shadow-sm">
                            <div className="grid gap-10 lg:grid-cols-[1.05fr_0.95fr]">
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#0f766e]">
                                        How teams work
                                    </p>
                                    <h2 className="font-display mt-4 text-3xl font-semibold text-[#1f2a44]">
                                        A six-step operational loop
                                    </h2>
                                    <p className="mt-4 text-sm text-[#3d465d]">
                                        From setup to reporting, every module flows into the next.
                                        Teams stay aligned without switching tools or losing
                                        context.
                                    </p>
                                    <div className="mt-6 grid gap-4">
                                        {workflow.map((step) => (
                                            <div
                                                key={step.title}
                                                className="flex items-start gap-4 rounded-2xl border border-black/10 bg-white px-4 py-3"
                                            >
                                                <div
                                                    className={`mt-1 flex h-9 w-9 items-center justify-center rounded-xl ${step.tone}`}
                                                >
                                                    {step.icon}
                                                </div>
                                                <div>
                                                    <p className="text-sm font-semibold text-[#1f2a44]">
                                                        {step.title}
                                                    </p>
                                                    <p className="text-xs text-[#3d465d]">
                                                        {step.desc}
                                                    </p>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                                <div className="rounded-3xl border border-black/10 bg-[#fef6e8] p-8">
                                    <h3 className="text-xl font-semibold text-[#1f2a44]">
                                        Multi-team ready
                                    </h3>
                                    <p className="mt-3 text-sm text-[#3d465d]">
                                        Admins can invite new teams, assign roles, and keep finance,
                                        sales, and inventory aligned inside the same organization.
                                    </p>
                                    <div className="mt-6 space-y-3 text-sm text-[#1f2a44]">
                                        {[
                                            "Role-based access across modules",
                                            "User invites and organization switching",
                                            "Profile and account verification workflows",
                                            "Clear audit trail for every order",
                                        ].map((item) => (
                                            <div key={item} className="flex items-center gap-2">
                                                <FiCheckCircle className="h-4 w-4 text-[#0f766e]" />
                                                {item}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                <section id="security" className="relative py-20">
                    <div className="mx-auto max-w-7xl px-6">
                        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#0f766e]">
                                    Governance
                                </p>
                                <h2 className="font-display mt-3 text-3xl font-semibold text-[#1f2a44] md:text-4xl">
                                    Control, clarity, and accountability
                                </h2>
                            </div>
                            <p className="max-w-xl text-sm text-[#3d465d]">
                                Teams can scale without losing control. Roles, invites,
                                verification, and settings keep sensitive data safe and workflows
                                predictable.
                            </p>
                        </div>

                        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                            {trustPoints.map((item) => (
                                <div
                                    key={item.title}
                                    className="rounded-2xl border border-black/10 bg-white/80 px-5 py-6 shadow-sm"
                                >
                                    <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#1f2a44] text-white">
                                        {item.icon}
                                    </div>
                                    <h3 className="text-sm font-semibold text-[#1f2a44]">
                                        {item.title}
                                    </h3>
                                    <p className="mt-2 text-xs text-[#3d465d]">{item.desc}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                <section className="relative py-20">
                    <div className="mx-auto max-w-7xl px-6">
                        <div className="rounded-[32px] border border-black/10 bg-[#1f2a44] p-10 text-white shadow-[0_30px_80px_rgba(15,23,42,0.25)]">
                            <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#fcd34d]">
                                        Ready to run FinAssist
                                    </p>
                                    <h2 className="font-display mt-4 text-3xl font-semibold">
                                        Replace scattered tools with one operational cockpit.
                                    </h2>
                                    <p className="mt-3 text-sm text-white/70">
                                        From POS to manufacturing, accounting to website content,
                                        the full workflow is already mapped. Invite your team and
                                        get the first report out today.
                                    </p>
                                    <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                                        <a
                                            href="/auth/register"
                                            className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#1f2a44]"
                                        >
                                            Start now
                                            <FiArrowRight />
                                        </a>
                                        <a
                                            href="/auth/login"
                                            className="inline-flex items-center justify-center gap-2 rounded-full border border-white/40 px-6 py-3 text-sm font-semibold text-white"
                                        >
                                            Sign in
                                        </a>
                                    </div>
                                </div>
                                <div className="rounded-3xl bg-white/10 p-6">
                                    <h3 className="text-lg font-semibold">What you get day one</h3>
                                    <div className="mt-4 space-y-3 text-sm text-white/80">
                                        {[
                                            "Multi-account ledger with VAT visibility",
                                            "Orders, POS, and transaction tracking",
                                            "Products, categories, and gallery tools",
                                            "Roles, invites, and verified access",
                                        ].map((item) => (
                                            <div key={item} className="flex items-start gap-2">
                                                <FiCheckCircle className="mt-0.5 h-4 w-4 text-[#fcd34d]" />
                                                {item}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                <footer className="border-t border-black/10 bg-white/70 py-10">
                    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-6 md:flex-row md:items-center md:justify-between">
                        <div>
                            <p className="text-sm font-semibold text-[#1f2a44]">FinAssist</p>
                            <p className="mt-2 text-xs text-[#3d465d]">
                                Unified operations for wholesale, retail, and manufacturing teams.
                            </p>
                        </div>
                        <div className="flex flex-wrap gap-6 text-xs font-medium text-[#1f2a44]">
                            <a href="#features" className="hover:text-[#0f766e]">
                                Features
                            </a>
                            <a href="#modules" className="hover:text-[#0f766e]">
                                Modules
                            </a>
                            <a href="#pricing" className="hover:text-[#0f766e]">
                                Pricing
                            </a>
                            <a href="#reports" className="hover:text-[#0f766e]">
                                Reports
                            </a>
                            <a href="#security" className="hover:text-[#0f766e]">
                                Security
                            </a>
                        </div>
                    </div>
                </footer>
            </div>
        </>
    );
};

export default Homepage;
