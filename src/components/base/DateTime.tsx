import { useEffect, useState } from "react";
import { formatDateTime } from "@/utils/date";

const DateTime = () => {
    const [now, setNow] = useState<Date>(() => new Date());

    useEffect(() => {
        const id = setInterval(() => setNow(new Date()), 5000);
        return () => clearInterval(id);
    }, []);

    return <div className="text-sm text-slate-500">{formatDateTime(now.toISOString())}</div>;
};

export default DateTime;
