import { Outlet, useNavigation } from "react-router-dom";
import { AuthProvider } from "./providers/auth-provider";
import { Toaster } from "./components/ui/sonner";
import { TooltipProvider } from "./components/ui/tooltip";

function App() {
    const navigation = useNavigation();

    // This will be true whenever a lazy route is downloading its chunk!
    const isLoading = navigation.state === "loading";
    return (
        <TooltipProvider>
            <AuthProvider>
                {/* Global Top Loading Bar */}
                {isLoading && (
                    <div className="fixed top-0 left-0 z-[9999] h-1 w-full bg-primary overflow-hidden">
                        <div className="h-full w-full bg-emerald-500 animate-pulse transition-all duration-300 origin-left"></div>
                    </div>
                )}
                <Outlet />
                <Toaster theme="light" />
            </AuthProvider>
        </TooltipProvider>
    );
}

export default App;
