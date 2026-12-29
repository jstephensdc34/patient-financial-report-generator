import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import Dashboard from "./pages/Dashboard";
import VerificationFormPage from "./pages/VerificationForm";
import EditVerificationPage from "./pages/EditVerification";
import BenefitsOutput from "./pages/BenefitsOutput";
import BenefitsOutputCompact from "./pages/BenefitsOutputCompact";
import SignDocument from "./pages/SignDocument";
import SharedReport from "./pages/SharedReport";
import TreatmentPlanBuilder from "./pages/TreatmentPlanBuilder";
import TreatmentPlanEstimate from "./pages/TreatmentPlanEstimate";
import CombinedReport from "./pages/CombinedReport";
import ProceduresAdmin from "./pages/admin/ProceduresAdmin";
import InsuranceAdmin from "./pages/admin/InsuranceAdmin";
import FeeScheduleAdmin from "./pages/admin/FeeScheduleAdmin";
import PracticeSettingsPage from "./pages/admin/PracticeSettings";
import DisclosuresAdmin from "./pages/admin/DisclosuresAdmin";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            {/* Public routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/sign/:token" element={<SignDocument />} />
            <Route path="/shared-report" element={<SharedReport />} />
            
            {/* Protected routes */}
            <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/verification" element={<ProtectedRoute><VerificationFormPage /></ProtectedRoute>} />
            <Route path="/verification/:id/edit" element={<ProtectedRoute><EditVerificationPage /></ProtectedRoute>} />
            <Route path="/verification/:id/output" element={<ProtectedRoute><BenefitsOutput /></ProtectedRoute>} />
            <Route path="/verification/:id/compact" element={<ProtectedRoute><BenefitsOutputCompact /></ProtectedRoute>} />
            <Route path="/verification/:id/treatment-plan" element={<ProtectedRoute><TreatmentPlanBuilder /></ProtectedRoute>} />
            <Route path="/verification/:id/treatment-plan/estimate/:planId" element={<ProtectedRoute><TreatmentPlanEstimate /></ProtectedRoute>} />
            <Route path="/verification/:id/treatment-plan/estimate/:planId/print" element={<ProtectedRoute><CombinedReport /></ProtectedRoute>} />
            <Route path="/admin/procedures" element={<ProtectedRoute><ProceduresAdmin /></ProtectedRoute>} />
            <Route path="/admin/insurance" element={<ProtectedRoute><InsuranceAdmin /></ProtectedRoute>} />
            <Route path="/admin/fee-schedules" element={<ProtectedRoute><FeeScheduleAdmin /></ProtectedRoute>} />
            <Route path="/admin/practice-settings" element={<ProtectedRoute><PracticeSettingsPage /></ProtectedRoute>} />
            <Route path="/admin/disclosures" element={<ProtectedRoute><DisclosuresAdmin /></ProtectedRoute>} />
            
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
