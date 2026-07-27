export {};

declare global {
    interface Window {
        turnstile?: {
            render: (el: HTMLElement, params: unknown) => string;
            reset: (id?: string) => void;
            remove: (id: string) => void;
        };
    }
}
