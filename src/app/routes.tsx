import { createBrowserRouter } from "react-router";
import LandingPage from "./pages/LandingPage";
import RoleSelectionPage from "./pages/RoleSelectionPage";
import OTPLoginPage from "./pages/OTPLoginPage";
import CustomerDashboard from "./pages/CustomerDashboard";
import ProviderDashboard from "./pages/ProviderDashboard";
import RegisterProviderPage from "./pages/RegisterProviderPage";
import FoodDonorDashboard from "./pages/FoodDonorDashboard";
import NGODashboard from "./pages/NGODashboard";
import UnifiedDashboard from "./pages/UnifiedDashboard";
import SetupGuide from "./components/SetupGuide";

export const router = createBrowserRouter([
  {
    path: "/",
    Component: LandingPage,
  },
  {
    path: "/role-selection",
    Component: RoleSelectionPage,
  },
  {
    path: "/login",
    Component: OTPLoginPage,
  },
  {
    path: "/customer-dashboard",
    Component: CustomerDashboard,
  },
  {
    path: "/provider-dashboard",
    Component: ProviderDashboard,
  },
  {
    path: "/register-provider",
    Component: RegisterProviderPage,
  },
  {
    path: "/food-donor-dashboard",
    Component: FoodDonorDashboard,
  },
  {
    path: "/ngo-dashboard",
    Component: NGODashboard,
  },
  {
    path: "/dashboard",
    Component: UnifiedDashboard,
  },
  {
    path: "/setup",
    Component: SetupGuide,
  },
]);