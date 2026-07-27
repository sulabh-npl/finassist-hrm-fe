import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "../ui/dialog";

import { IoIosHelpCircleOutline } from "react-icons/io";

const shortCutKeys = [
    { keys: ["Ctrl", "Shift", "A"], description: "Quick Add" },
    { keys: ["Ctrl", "Shift", "F"], description: "Search Records" },
    { keys: ["Ctrl", "Shift", "N"], description: "Create New Entry" },
    { keys: ["Ctrl", "Shift", "E"], description: "Export Data" },
    { keys: ["Ctrl", "Shift", "I"], description: "Import Data" },
    { keys: ["Ctrl", "Shift", "H"], description: "Open Help Dialog" },
];

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
    <section className="space-y-3">
        <h3 className="text-sm font-semibold tracking-wide text-slate-900 uppercase dark:text-slate-100">
            {title}
        </h3>

        <div className="space-y-2 text-sm text-slate-600 dark:text-slate-400">{children}</div>
    </section>
);

const ShortcutKey = ({ keyName }: { keyName: string }) => (
    <kbd className="rounded-md border border-slate-300 bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700 shadow-sm dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
        {keyName}
    </kbd>
);

const HelpDialog = () => {
    const buildTime = new Date(__BUILD_TIME__);

    return (
        <Dialog>
            <DialogTrigger asChild>
                <button className="rounded-full bg-slate-100 text-slate-600 transition-colors hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:hover:bg-slate-700">
                    <span className="sr-only">Help</span>

                    <IoIosHelpCircleOutline className="h-5 w-5" />
                </button>
            </DialogTrigger>

            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
                <DialogHeader className="space-y-2">
                    <DialogTitle className="text-2xl">Help & Documentation</DialogTitle>

                    <DialogDescription>
                        Quick reference guide for navigating and using the application efficiently.
                    </DialogDescription>
                </DialogHeader>

                <div className="mt-6 space-y-8">
                    {/* Getting Started */}
                    <Section title="Getting Started">
                        <p>
                            This application helps you manage records, transactions, and related
                            workflows in a structured and searchable way.
                        </p>

                        <ul className="list-disc space-y-1 pl-5">
                            <li>Use the sidebar or navigation menu to switch between modules.</li>

                            <li>Most tables support filtering, sorting, and searching.</li>

                            <li>Changes may save automatically depending on the module.</li>

                            <li>Use keyboard shortcuts for faster navigation and actions.</li>
                        </ul>
                    </Section>

                    {/* Keyboard Shortcuts */}
                    <Section title="Keyboard Shortcuts">
                        <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
                            <table className="w-full border-collapse text-sm">
                                <thead className="bg-slate-100 dark:bg-slate-900">
                                    <tr>
                                        <th className="px-4 py-3 text-left font-medium">
                                            Shortcut
                                        </th>

                                        <th className="px-4 py-3 text-left font-medium">Action</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {shortCutKeys.map((shortcut, index) => (
                                        <tr
                                            key={index}
                                            className="border-t border-slate-200 dark:border-slate-800"
                                        >
                                            <td className="px-4 py-3">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    {shortcut.keys.map((keyName) => (
                                                        <ShortcutKey
                                                            key={keyName}
                                                            keyName={keyName}
                                                        />
                                                    ))}
                                                </div>
                                            </td>

                                            <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                                                {shortcut.description}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </Section>

                    {/* Troubleshooting */}
                    <Section title="Troubleshooting">
                        <ul className="list-disc space-y-1 pl-5">
                            <li>Refresh the page if data appears outdated or incomplete.</li>

                            <li>
                                Clear browser cache if the interface behaves unexpectedly. Browsers
                                love pretending cached JavaScript from three deployments ago is
                                still spiritually relevant.
                            </li>

                            <li>Check internet connectivity before importing or exporting data.</li>

                            <li>Large datasets may take time to process on older devices.</li>
                        </ul>
                    </Section>

                    {/* Version */}
                    <Section title="Application Info">
                        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900">
                            <div className="space-y-1 text-sm">
                                <p>
                                    <span className="font-medium">Environment:</span> Production
                                </p>
                                <p>
                                    <span className="font-medium">Build:</span>{" "}
                                    {buildTime.toLocaleDateString(undefined, {
                                        year: "numeric",
                                        month: "long",
                                        day: "numeric",
                                    })}{" "}
                                    {buildTime.toLocaleTimeString()}
                                </p>
                            </div>
                        </div>
                    </Section>
                </div>
            </DialogContent>
        </Dialog>
    );
};

export default HelpDialog;
