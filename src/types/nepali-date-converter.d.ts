declare module "nepali-date-converter" {
    export default class NepaliDate {
        constructor(year: number, month: number, day: number);
        constructor(date: Date);
        constructor(dateString: string);
        toJsDate(): Date;
        getBS(): { year: number; month: number; date: number; day: number };
        format(formatString: string): string;
    }
}
