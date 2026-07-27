interface ReferenceInputProps {
    value: string;
    onChange: (value: string) => void;
    className?: string;
}

const ReferenceInput: React.FC<ReferenceInputProps> = ({ value, onChange }) => {
    const handleOrderReferenceChange = (newSuffix: string) => {
        // Reconstruct the full reference string keeping the prefix intact
        //  setForm((prev) => ({
        //      ...prev,
        //      name: `${refPrefix}${newSuffix}`,
        //  }));
        const lastDashIndex = value.lastIndexOf("-");
        const refPrefix = lastDashIndex !== -1 ? value.substring(0, lastDashIndex + 1) : ""; // e.g., "INV-8283-"
        const newValue = `${refPrefix}${newSuffix}`;
        onChange(newValue);
    };

    // Extract prefix and suffix dynamically based on the last hyphen
    const safeName = value || "";
    const lastDashIndex = safeName.lastIndexOf("-");
    const refPrefix = lastDashIndex !== -1 ? safeName.substring(0, lastDashIndex + 1) : ""; // e.g., "INV-8283-"
    const refSuffix = lastDashIndex !== -1 ? safeName.substring(lastDashIndex + 1) : safeName; // e.g., "000021"

    return (
        <div className="flex h-8 w-full items-center overflow-hidden rounded-md border border-slate-300 bg-white transition-shadow focus-within:border-slate-400 focus-within:outline-none focus-within:ring-1 focus-within:ring-slate-300">
            {refPrefix && (
                <span className="flex h-full shrink-0 whitespace-nowrap items-center bg-slate-50 px-3 text-sm text-slate-500 border-r border-slate-300 select-none">
                    {refPrefix}
                </span>
            )}
            <input
                id="order-name"
                className="flex-1 bg-transparent px-3 py-1.5 text-sm text-slate-900 outline-none placeholder:text-slate-400 min-w-0"
                value={refSuffix}
                onChange={(e) => handleOrderReferenceChange(e.target.value)}
                placeholder="000021"
            />
        </div>
    );
};

export default ReferenceInput;
