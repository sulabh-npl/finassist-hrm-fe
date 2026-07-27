import * as React from "react";
import { Check, ChevronsUpDown, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

interface SearchSelectProps {
    options: { value: string; label: string, disabled?: boolean }[];
    value: string;
    onSelect: (value: string) => void;
    placeholder?: string;
    className?: string;
    disabled?: boolean;
    icon?: React.ReactNode;
}

export default function SearchSelect({
    options,
    value,
    onSelect,
    placeholder = "Select...",
    disabled = false,
    className,
    icon,
}: SearchSelectProps) {
    const [open, setOpen] = React.useState(false);

    // Stop propagation so clicking 'X' doesn't immediately open the popover
    const handleClear = (e: React.MouseEvent) => {
        e.stopPropagation();
        onSelect("");
    };

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
                <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={open}
                    disabled={disabled}
                    className={cn(
                        "w-full justify-between font-normal px-3 h-10 border-slate-200 bg-white shadow-none hover:bg-white focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-shadow",
                        !value && "text-slate-500",
                        className,
                    )}
                >
                    {icon && <span className="mr-1">{icon}</span>}
                    <span className={cn("truncate text-sm", value ? "text-slate-900" : "text-slate-500")}>
                        {value
                            ? options.find((option) => option.value === value)?.label
                            : placeholder}
                    </span>
                    <div className="flex items-center gap-1">
                        {value && !disabled && (
                            <div
                                role="button"
                                tabIndex={0}
                                className="flex h-4 w-4 items-center justify-center hover:bg-slate-200"
                                onClick={handleClear}
                                onKeyDown={(e) => e.key === "Enter" && handleClear(e as any)}
                            >
                                <X className="h-3 w-3 shrink-0 opacity-50 hover:opacity-100" />
                            </div>
                        )}
                        <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
                    </div>
                </Button>
            </PopoverTrigger>

            {/* 
              The 'w-[var(--radix-popover-trigger-width)]' class ensures 
              the dropdown is exactly the same width as the input button 
            */}
            <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
                <Command>
                    <CommandInput placeholder="Search..." className="h-9" />
                    <CommandList>
                        <CommandEmpty>No results found.</CommandEmpty>
                        <CommandGroup>
                            {options.map((option) => (
                                <CommandItem
                                    key={option.value}
                                    // cmk filter uses value, so we pass label for text searching
                                    value={option.label}
                                    onSelect={() => {
                                        onSelect(option.value === value ? "" : option.value);
                                        setOpen(false);
                                    }}
                                    disabled={option.disabled}
                                >
                                    <Check
                                        className={cn(
                                            "mr-2 h-4 w-4",
                                            value === option.value ? "opacity-100" : "opacity-0",
                                        )}
                                    />
                                    <span className="truncate">{option.label}</span>
                                </CommandItem>
                            ))}
                        </CommandGroup>
                    </CommandList>
                </Command>
            </PopoverContent>
        </Popover>
    );
}
