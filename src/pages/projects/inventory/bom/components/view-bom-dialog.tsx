import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { BOM } from "@/types/production";
import { formatDateTime } from "@/utils/date";

interface ViewBOMDialogProps {
    isOpen: boolean;
    setIsOpen: (isOpen: boolean) => void;
    bom: BOM;
}

export default function ViewBOMDialog({ isOpen, setIsOpen, bom }: ViewBOMDialogProps) {
    const consumeLines = bom.planLines?.filter(l => l.direction === "CONSUME") || [];
    const produceLines = bom.planLines?.filter(l => l.direction === "PRODUCE") || [];

    return (
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
            <DialogContent className="!max-w-4xl p-0 overflow-hidden bg-slate-50 border-slate-200">
                <DialogHeader className="px-6 py-4 border-b border-slate-200 bg-white">
                    <DialogTitle className="text-xl text-emerald-950 flex items-center gap-2">
                        {bom.name}
                        <span className="text-xs font-normal text-slate-400 bg-slate-100 px-2 py-0.5 rounded">
                            BOM
                        </span>
                    </DialogTitle>
                    {bom.description && <p className="text-sm text-slate-500 mt-1">{bom.description}</p>}
                </DialogHeader>

                <div className="p-6 max-h-[80vh] overflow-y-auto space-y-6">
                    <div className="grid grid-cols-2 gap-4">
                        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                            <h3 className="text-sm font-semibold text-slate-800 mb-1">Details</h3>
                            <div className="space-y-2 text-sm text-slate-600">
                                <p><span className="font-medium text-slate-500">Created At:</span> {formatDateTime(bom.createdAt)}</p>
                                <p><span className="font-medium text-slate-500">Last Updated:</span> {formatDateTime(bom.updatedAt)}</p>
                            </div>
                        </div>
                        {bom.notes && (
                            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                                <h3 className="text-sm font-semibold text-slate-800 mb-1">Notes</h3>
                                <p className="text-sm text-slate-600 whitespace-pre-wrap">{bom.notes}</p>
                            </div>
                        )}
                    </div>

                    <div className="space-y-4">
                        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                            <div className="px-4 py-3 border-b border-emerald-100 bg-emerald-50/50 font-semibold text-emerald-900">
                                Output Lines (Produce)
                            </div>
                            <table className="w-full text-sm text-left text-slate-600">
                                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                                    <tr>
                                        <th className="px-4 py-3 font-medium">SKU</th>
                                        <th className="px-4 py-3 font-medium">Description</th>
                                        <th className="px-4 py-3 font-medium text-right">Quantity</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {produceLines.length ? produceLines.map(l => (
                                        <tr key={l.id} className="hover:bg-slate-50/50">
                                            <td className="px-4 py-3 font-medium text-slate-900">{l.sku?.name || l.skuId}</td>
                                            <td className="px-4 py-3">{l.description || "—"}</td>
                                            <td className="px-4 py-3 text-right">{l.quantity}</td>
                                        </tr>
                                    )) : (
                                        <tr><td colSpan={3} className="px-4 py-4 text-center text-slate-400">No produce lines</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>

                        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                            <div className="px-4 py-3 border-b border-amber-100 bg-amber-50/50 font-semibold text-amber-900">
                                Input Lines (Consume)
                            </div>
                            <table className="w-full text-sm text-left text-slate-600">
                                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                                    <tr>
                                        <th className="px-4 py-3 font-medium">SKU</th>
                                        <th className="px-4 py-3 font-medium">Description</th>
                                        <th className="px-4 py-3 font-medium text-right">Quantity</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {consumeLines.length ? consumeLines.map(l => (
                                        <tr key={l.id} className="hover:bg-slate-50/50">
                                            <td className="px-4 py-3 font-medium text-slate-900">{l.sku?.name || l.skuId}</td>
                                            <td className="px-4 py-3">{l.description || "—"}</td>
                                            <td className="px-4 py-3 text-right">{l.quantity}</td>
                                        </tr>
                                    )) : (
                                        <tr><td colSpan={3} className="px-4 py-4 text-center text-slate-400">No consume lines</td></tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
