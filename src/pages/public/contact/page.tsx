import { apiClient } from "@/utils/api";
import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    Lock,
    User,
    Phone,
    Mail,
    Wallet,
    AlertCircle,
    TrendingUp,
    TrendingDown,
    Building2,
    CheckCircle2,
} from "lucide-react";
import { formatDate } from "@/utils/date";
import { formatAmount } from "@/utils/currency";

// Imported Types
import type { Contact } from "@/types/contact";
import type { DocumentEntry, DocumentPayment } from "@/types/document";
import type { Account } from "@/types/account";

interface PublicDetails {
    data: Contact;
    arAccount: Account;
    apAccount: Account;
    orders: DocumentEntry[];
    payments: DocumentPayment[];
    quotations: DocumentEntry[];
}

const PublicEntityPage = () => {
    const { entityId } = useParams<{ entityId: string }>();
    const [entityDetails, setEntityDetails] = useState<PublicDetails | null>(null);
    const [password, setPassword] = useState("");
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const loadEntity = async (id: string, pwd: string) => {
        setIsLoading(true);
        setError(null);
        try {
            const response = await apiClient.get(`/public/contact/${id}`, {
                headers: { Authorization: `Bearer ${pwd}` },
            });
            setEntityDetails(response.data.data);
            setIsAuthenticated(true);
        } catch (err: any) {
            setError(err.response?.data?.message || "Invalid password or entity not found");
            setIsAuthenticated(false);
        } finally {
            setIsLoading(false);
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (entityId && password) {
            loadEntity(entityId, password);
        }
    };

    const getStatusBadge = (status: string) => {
        switch (status) {
            case "PAID":
            case "COMPLETED":
            case "APPROVED":
            case "POSTED":
                return <Badge className="bg-green-500 hover:bg-green-600">{status}</Badge>;
            case "PENDING":
            case "DRAFT":
                return <Badge variant="secondary">{status}</Badge>;
            case "PARTIAL":
                return <Badge className="bg-yellow-500 hover:bg-yellow-600">{status}</Badge>;
            case "CANCELLED":
            case "VOID":
                return <Badge variant="destructive">{status}</Badge>;
            default:
                return <Badge variant="outline">{status}</Badge>;
        }
    };

    const getTypeBadge = (type: string) => {
        switch (type) {
            case "SALE":
            case "CUSTOMER":
                return <Badge className="bg-blue-500 hover:bg-blue-600">{type}</Badge>;
            case "PURCHASE":
            case "SUPPLIER":
                return <Badge className="bg-purple-500 hover:bg-purple-600">{type}</Badge>;
            default:
                return <Badge variant="secondary">{type}</Badge>;
        }
    };

    useEffect(() => {
        setIsAuthenticated(false);
        setEntityDetails(null);
        setPassword("");
        setError(null);
    }, [entityId]);

    // Password Entry Screen
    if (!isAuthenticated) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 flex items-center justify-center p-4">
                <Card className="w-full max-w-md shadow-lg">
                    <CardHeader className="text-center">
                        <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-4">
                            <Lock className="w-8 h-8 text-primary" />
                        </div>
                        <CardTitle className="text-2xl">Client Portal Access</CardTitle>
                        <CardDescription>
                            Enter your secure password to view your account details
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div className="space-y-2">
                                <Input
                                    type="password"
                                    placeholder="Enter password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="text-center text-lg tracking-widest"
                                    autoFocus
                                />
                            </div>
                            {error && (
                                <p className="text-sm text-destructive text-center">{error}</p>
                            )}
                            <Button
                                type="submit"
                                className="w-full"
                                disabled={isLoading || !password}
                            >
                                {isLoading ? "Verifying..." : "Access Dashboard"}
                            </Button>
                        </form>
                    </CardContent>
                </Card>
            </div>
        );
    }

    if (!entityDetails) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="animate-pulse text-muted-foreground flex items-center gap-2">
                    <div className="w-4 h-4 rounded-full bg-primary animate-bounce" />
                    Loading account data...
                </div>
            </div>
        );
    }

    const { data: entity, arAccount, apAccount, orders, payments, quotations } = entityDetails;

    // --- Financial Position Calculations ---
    const arDebit = arAccount?.totalDebits || 0;
    const arCredit = arAccount?.totalCredits || 0;
    const netAr = arDebit - arCredit; // Receivables (Debit Balance)

    const apDebit = apAccount?.totalDebits || 0;
    const apCredit = apAccount?.totalCredits || 0;
    const netAp = apCredit - apDebit; // Payables (Credit Balance)

    const totalNet = netAr - netAp;
    const netStatus = totalNet > 0 ? "Receivable" : totalNet < 0 ? "Payable" : "Settled";

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 p-4 md:p-8">
            <div className="max-w-7xl mx-auto space-y-6">
                {/* 1. Top Entity Info */}
                <Card className="shadow-sm">
                    <CardHeader>
                        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                            <div className="flex items-center gap-4">
                                <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center">
                                    <User className="w-8 h-8 text-primary" />
                                </div>
                                <div>
                                    <CardTitle className="text-2xl">{entity.name}</CardTitle>
                                    <CardDescription>
                                        {entity.bio || "Account Dashboard"}
                                    </CardDescription>
                                </div>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {entity.isCustomer && <Badge>Customer</Badge>}
                                {entity.isSupplier && <Badge variant="secondary">Supplier</Badge>}
                                {entity.isActive ? (
                                    <Badge className="bg-green-500">Active</Badge>
                                ) : (
                                    <Badge variant="destructive">Inactive</Badge>
                                )}
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                            <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                                <Phone className="w-5 h-5 text-muted-foreground" />
                                <div>
                                    <p className="text-xs text-muted-foreground uppercase font-semibold">
                                        Phone
                                    </p>
                                    <p className="font-medium text-sm">{entity.phone || "N/A"}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                                <Mail className="w-5 h-5 text-muted-foreground" />
                                <div>
                                    <p className="text-xs text-muted-foreground uppercase font-semibold">
                                        Email
                                    </p>
                                    <p className="font-medium text-sm">{entity.email || "N/A"}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                                <AlertCircle className="w-5 h-5 text-muted-foreground" />
                                <div>
                                    <p className="text-xs text-muted-foreground uppercase font-semibold">
                                        Credit Limit
                                    </p>
                                    <p className="font-medium text-sm">
                                        {formatAmount(entity.creditLimit || 0)}
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                                <Wallet className="w-5 h-5 text-muted-foreground" />
                                <div>
                                    <p className="text-xs text-muted-foreground uppercase font-semibold">
                                        Credit Days
                                    </p>
                                    <p className="font-medium text-sm">
                                        {entity.creditDays || 0} Days
                                    </p>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* 2. Comprehensive Financial Position Summary */}
                <Card className="shadow-sm border-t-4 border-t-primary">
                    <CardHeader className="pb-4">
                        <div className="flex justify-between items-start">
                            <div>
                                <CardTitle className="text-xl flex items-center gap-2">
                                    <Building2 className="w-5 h-5 text-primary" />
                                    Financial Position
                                </CardTitle>
                                <CardDescription className="mt-1">
                                    As of {formatDate(new Date().toISOString())}
                                </CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 divide-y md:divide-y-0 md:divide-x divide-border">
                            {/* Accounts Receivable block */}
                            <div className="space-y-4 md:pr-6 pt-4 md:pt-0">
                                <div className="flex items-center gap-2 text-muted-foreground font-semibold">
                                    <TrendingUp className="w-4 h-4 text-blue-500" />
                                    Accounts Receivable
                                </div>
                                <div className="space-y-2 text-sm">
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">Debit</span>
                                        <span className="font-medium">{formatAmount(arDebit)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">Credit</span>
                                        <span className="font-medium">
                                            {formatAmount(arCredit)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between pt-2 border-t font-semibold">
                                        <span>Net AR</span>
                                        <span className="text-blue-600 dark:text-blue-400">
                                            {formatAmount(netAr)}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Accounts Payable block */}
                            <div className="space-y-4 md:px-6 pt-4 md:pt-0">
                                <div className="flex items-center gap-2 text-muted-foreground font-semibold">
                                    <TrendingDown className="w-4 h-4 text-purple-500" />
                                    Accounts Payable
                                </div>
                                <div className="space-y-2 text-sm">
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">Debit</span>
                                        <span className="font-medium">{formatAmount(apDebit)}</span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-muted-foreground">Credit</span>
                                        <span className="font-medium">
                                            {formatAmount(apCredit)}
                                        </span>
                                    </div>
                                    <div className="flex justify-between pt-2 border-t font-semibold">
                                        <span>Net AP</span>
                                        <span className="text-purple-600 dark:text-purple-400">
                                            {formatAmount(netAp)}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Total Net Position block */}
                            <div className="space-y-4 md:pl-6 pt-4 md:pt-0 flex flex-col justify-center">
                                <div className="text-muted-foreground font-semibold">
                                    Total Net Position
                                </div>
                                <div>
                                    <div
                                        className={`text-3xl font-bold tracking-tight ${totalNet > 0 ? "text-orange-600" : totalNet < 0 ? "text-green-600" : "text-primary"}`}
                                    >
                                        {formatAmount(Math.abs(totalNet))}
                                    </div>
                                    <div className="mt-2 flex items-center gap-2">
                                        {netStatus === "Settled" ? (
                                            <Badge
                                                variant="outline"
                                                className="bg-green-50 text-green-700 border-green-200 gap-1"
                                            >
                                                <CheckCircle2 className="w-3 h-3" /> Settled
                                            </Badge>
                                        ) : (
                                            <Badge
                                                variant="secondary"
                                                className="font-semibold uppercase tracking-wider text-xs"
                                            >
                                                {netStatus}
                                            </Badge>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* 3. Tabular Data Section */}
                <Card className="shadow-sm">
                    <CardContent className="p-0">
                        <Tabs defaultValue="orders" className="w-full">
                            <div className="p-4 border-b">
                                <TabsList className="grid w-full md:w-[400px] grid-cols-3">
                                    <TabsTrigger value="orders">Orders</TabsTrigger>
                                    <TabsTrigger value="quotations">Quotations</TabsTrigger>
                                    <TabsTrigger value="payments">Payments</TabsTrigger>
                                </TabsList>
                            </div>

                            {/* Orders Tab */}
                            <TabsContent value="orders" className="m-0 p-0 outline-none">
                                {orders && orders.length > 0 ? (
                                    <div className="overflow-x-auto">
                                        <Table>
                                            <TableHeader className="bg-muted/50">
                                                <TableRow>
                                                    <TableHead className="w-[120px]">
                                                        Date
                                                    </TableHead>
                                                    <TableHead>Order Details</TableHead>
                                                    <TableHead>Type</TableHead>
                                                    <TableHead>Status</TableHead>
                                                    <TableHead className="text-right">
                                                        Total
                                                    </TableHead>
                                                    <TableHead className="text-right">
                                                        Paid
                                                    </TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {orders.map((order) => (
                                                    <TableRow
                                                        key={order.id}
                                                        className="hover:bg-muted/30"
                                                    >
                                                        <TableCell className="whitespace-nowrap">
                                                            {formatDate(order.createdAt)}
                                                        </TableCell>
                                                        <TableCell className="font-medium">
                                                            {order.name}
                                                        </TableCell>
                                                        <TableCell>
                                                            {getTypeBadge(order.documentType)}
                                                        </TableCell>
                                                        <TableCell>
                                                            {getStatusBadge(order.status)}
                                                        </TableCell>
                                                        <TableCell className="text-right font-semibold">
                                                            {formatAmount(order.grandTotal)}
                                                        </TableCell>
                                                        <TableCell className="text-right text-green-600">
                                                            {formatAmount(order.totalPaid)}
                                                        </TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    </div>
                                ) : (
                                    <div className="p-8 text-center text-muted-foreground">
                                        No orders found.
                                    </div>
                                )}
                            </TabsContent>

                            {/* Quotations Tab */}
                            <TabsContent value="quotations" className="m-0 p-0 outline-none">
                                {quotations && quotations.length > 0 ? (
                                    <div className="overflow-x-auto">
                                        <Table>
                                            <TableHeader className="bg-muted/50">
                                                <TableRow>
                                                    <TableHead className="w-[120px]">
                                                        Date
                                                    </TableHead>
                                                    <TableHead>Quotation</TableHead>
                                                    <TableHead>Status</TableHead>
                                                    <TableHead className="text-right">
                                                        Subtotal
                                                    </TableHead>
                                                    <TableHead className="text-right">
                                                        Tax
                                                    </TableHead>
                                                    <TableHead className="text-right">
                                                        Total Amount
                                                    </TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {quotations.map((quote) => (
                                                    <TableRow
                                                        key={quote.id}
                                                        className="hover:bg-muted/30"
                                                    >
                                                        <TableCell className="whitespace-nowrap">
                                                            {formatDate(quote.createdAt)}
                                                        </TableCell>
                                                        <TableCell className="font-medium">
                                                            {quote.name}
                                                        </TableCell>
                                                        <TableCell>
                                                            {getStatusBadge(quote.status)}
                                                        </TableCell>
                                                        <TableCell className="text-right">
                                                            {formatAmount(quote.subTotal)}
                                                        </TableCell>
                                                        <TableCell className="text-right">
                                                            {formatAmount(quote.totalTax)}
                                                        </TableCell>
                                                        <TableCell className="text-right font-semibold">
                                                            {formatAmount(quote.grandTotal)}
                                                        </TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    </div>
                                ) : (
                                    <div className="p-8 text-center text-muted-foreground">
                                        No quotations available.
                                    </div>
                                )}
                            </TabsContent>

                            {/* Payments Tab */}
                            <TabsContent value="payments" className="m-0 p-0 outline-none">
                                {payments && payments.length > 0 ? (
                                    <div className="overflow-x-auto">
                                        <Table>
                                            <TableHeader className="bg-muted/50">
                                                <TableRow>
                                                    <TableHead className="">Date</TableHead>
                                                    <TableHead>Reference / Notes</TableHead>
                                                    <TableHead>Status</TableHead>
                                                    <TableHead className="text-right">
                                                        Amount
                                                    </TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {payments.map((payment) => (
                                                    <TableRow
                                                        key={payment.id}
                                                        className="hover:bg-muted/30"
                                                    >
                                                        <TableCell className="whitespace-nowrap">
                                                            {formatDate(payment.paymentDate)}
                                                        </TableCell>
                                                        <TableCell className="font-medium">
                                                            {payment.name ||
                                                                payment.description ||
                                                                "-"}
                                                        </TableCell>
                                                        <TableCell>
                                                            {getStatusBadge(payment.status)}
                                                        </TableCell>
                                                        <TableCell className="text-right font-semibold">
                                                            {formatAmount(payment.totalAmount)}
                                                        </TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    </div>
                                ) : (
                                    <div className="p-8 text-center text-muted-foreground">
                                        No payment history recorded.
                                    </div>
                                )}
                            </TabsContent>
                        </Tabs>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
};

export default PublicEntityPage;
