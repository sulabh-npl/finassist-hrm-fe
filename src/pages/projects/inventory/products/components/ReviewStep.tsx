import type { ProductCategory } from "@/types/inventory";
import { CheckCircle2 } from "lucide-react";
import type { FormState } from "../create";

interface ReviewStepProps {
    form: FormState;
    categories: ProductCategory[];
    hasMultipleVariants: boolean;
}

const ReviewStep = ({ form, categories, hasMultipleVariants }: ReviewStepProps) => {
    return (
        <div className="p-8 space-y-6 animate-in fade-in slide-in-from-right-2">
            <div className="text-center space-y-3 mb-8">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#1b4332]/10 ring-8 ring-[#1b4332]/5">
                    <CheckCircle2 className="h-7 w-7 text-[#1b4332]" />
                </div>
                <h2 className="text-2xl font-bold text-[#0d1c2f]">Review & Save</h2>
                <p className="text-[#414844]">
                    Almost done! Review the product details before creating.
                </p>
            </div>

            <div className="max-w-3xl mx-auto rounded-xl border border-[#c1c8c2] bg-white overflow-hidden shadow-sm">
                <div className="grid sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#c1c8c2] border-b border-[#c1c8c2] bg-[#f8f9ff]">
                    <div className="p-4 text-center sm:text-left">
                        <span className="block text-xs font-semibold text-[#414844] uppercase mb-1">
                            Product
                        </span>
                        <span className="font-semibold text-[#0d1c2f]">{form.name || "—"}</span>
                    </div>
                    <div className="p-4 text-center sm:text-left">
                        <span className="block text-xs font-semibold text-[#414844] uppercase mb-1">
                            Category
                        </span>
                        <span className="font-medium text-[#414844]">
                            {categories.find((c) => c.id === form.categoryId)?.name ||
                                "Uncategorized"}
                        </span>
                    </div>
                    <div className="p-4 text-center sm:text-left">
                        <span className="block text-xs font-semibold text-[#414844] uppercase mb-1">
                            Total Variants
                        </span>
                        <span className="inline-flex items-center justify-center bg-[#1b4332]/10 text-[#1b4332] font-bold px-2.5 py-0.5 rounded-full text-sm">
                            {hasMultipleVariants ? form.skus.length : 1}
                        </span>
                    </div>
                </div>

                <div className="p-4 text-sm text-[#414844] bg-[#f8f9ff]">
                    <p className="font-medium text-[#0d1c2f] mb-2">Variant Summary:</p>
                    <ul className="list-disc pl-5 space-y-1">
                        {form.skus.slice(0, 3).map((s) => (
                            <li key={s.code}>
                                {s.name} <span className="text-slate-400">— {s.code}</span>
                            </li>
                        ))}
                        {form.skus.length > 3 && (
                            <li className="text-[#1b4332] font-medium list-none -ml-5 mt-2">
                                + {form.skus.length - 3} more variants
                            </li>
                        )}
                    </ul>
                </div>
            </div>
        </div>
    );
};

export default ReviewStep;
