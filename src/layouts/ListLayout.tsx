import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react"; // Added Download icon
import { RiFileExcel2Line } from "react-icons/ri";

interface ListLayoutProps {
    children: React.ReactNode;
    title: string;
    subtitle?: string;
    onCreate?: () => void;
    onExport?: () => void;
    createLabel?: string;
    exportLabel?: string;
    createDisabled?: boolean;
    exportDisabled?: boolean;
    extraActions?: React.ReactNode;
}

const ListLayout: React.FC<ListLayoutProps> = ({
    children,
    title,
    subtitle,
    onCreate,
    onExport,
    createLabel = "Create",
    exportLabel = "Export",
    createDisabled = false,
    exportDisabled = false,
    extraActions,
}) => {
    return (
        <div className="flex flex-col w-full max-w-screen-2xl mx-auto space-y-4">
            {/* Page Header */}
            <header className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="">
                    <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">
                        {title}
                    </h1>
                    {subtitle && (
                        <p className="text-sm text-gray-500 max-w-2xl leading-relaxed">
                            {subtitle}
                        </p>
                    )}
                </div>

                {/* Actions Group */}
                <div className="flex flex-row items-center gap-3 w-full sm:w-auto">
                    {onExport && (
                        <Button
                            variant="outline"
                            onClick={onExport}
                            disabled={exportDisabled}
                            className="flex-1 sm:flex-none h-9 px-5 rounded border-gray-300 text-gray-700 bg-white hover:bg-gray-50 hover:text-gray-900 transition-all duration-200 flex items-center justify-center gap-2 font-medium"
                        >
                            <RiFileExcel2Line className="h-4 w-4 text-gray-500" />
                            <span>{exportLabel}</span>
                        </Button>
                    )}

                    {extraActions}

                    {onCreate && (
                        <Button
                            onClick={onCreate}
                            disabled={createDisabled}
                            className="flex-1 sm:flex-none h-9 px-5 rounded bg-[#004D40] text-white hover:bg-[#00382E] transition-all duration-200 flex items-center justify-center gap-2 font-medium"
                        >
                            <Plus className="h-4 w-4" />
                            <span>{createLabel}</span>
                        </Button>
                    )}
                </div>
            </header>

            {/* Content Area */}
            <main className="w-full space-y-4">{children}</main>
        </div>
    );
};

export default ListLayout;
