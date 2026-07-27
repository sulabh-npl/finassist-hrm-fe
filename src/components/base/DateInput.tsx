import { useProject } from "@/providers/project-provider";
import { Input } from "../ui/input";
import NepaliDateInput from "./nepali-date-input";

export interface DateInputProps {
    id?: string;
    value?: string | null; // Now explicitly handles potential null/undefined from forms
    onChange: (value: string) => void;
    placeholder?: string;
    className?: string;
    disabled?: boolean;
    min?: string; // Minimum date
    max?: string; // Maximum date
}

const DateInput: React.FC<DateInputProps> = ({
    id,
    value,
    onChange,
    placeholder,
    className,
    disabled,
    min,
    max,
}) => {
    const { dateFormat } = useProject();
    if (dateFormat === "AD") {
        return (
            <Input
                id={id}
                type="date"
                value={value || ""} // Ensure value is a string for the input
                onChange={(e) => onChange(e.target.value)}
                disabled={disabled}
                min={min}
                max={max}
                placeholder={placeholder}
                className={className}
            />
        );
    } else {
        return (
            <NepaliDateInput
                id={id}
                value={value || ""} // Ensure value is a string for the input
                onChange={onChange}
                placeholder={placeholder}
                className={className}
                disabled={disabled}
                min={min}
                max={max}
            />
        );
    }
};

export default DateInput;
