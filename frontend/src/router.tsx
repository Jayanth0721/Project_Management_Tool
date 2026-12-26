import { createRouter, createRootRoute, createRoute, Outlet } from "@tanstack/react-router";
import { LoginPage } from "@/pages/LoginPage";
import { RegisterPage } from "@/pages/RegisterPage";
import { ForgotPasswordPage } from "@/pages/ForgotPasswordPage";
import { AcceptInvitationPage } from "@/pages/AcceptInvitationPage";
import { ResetPasswordPage } from "@/pages/ResetPasswordPage";
import { OnboardingPage } from "@/pages/OnboardingPage";
import { LandingPage } from "@/pages/LandingPage";
import { AppLayout } from "@/components/layout/AppLayout";
import { DashboardPage } from "@/pages/app/DashboardPage";
import { ProfilePage } from "@/pages/app/ProfilePage";
import { WorkspaceSettingsPage } from "@/pages/app/WorkspaceSettingsPage";
import { ProjectsPage } from "@/pages/app/ProjectsPage";
import { SpacesPage } from "@/pages/app/SpacesPage";
import { SearchPage } from "@/pages/app/SearchPage";
import { AboutPage } from "@/pages/app/AboutPage";
import { NotificationsPage as _NotificationsPage } from "@/pages/app/NotificationsPage"; // kept for type compat
import { IssueDetailPage } from "@/pages/app/IssueDetailPage";
import { PageDetailPage } from "@/pages/app/PageDetailPage";
import { SpacePage } from "@/pages/app/SpacePage";
import { PageCreatePage } from "@/pages/app/PageCreatePage";
import { ProjectDetailPage } from "@/pages/app/ProjectDetailPage";
import { BoardPage } from "@/pages/app/BoardPage";
import { BacklogPage } from "@/pages/app/BacklogPage";
import { GanttPage } from "@/pages/app/GanttPage";
import { PluginsPage } from "@/pages/app/PluginsPage";
import { SecurityPage } from "@/pages/app/SecurityPage";
import { AppearancePage } from "@/pages/app/AppearancePage";
import { NotificationPrefsPage } from "@/pages/app/NotificationPrefsPage";
import { EpicsRoadmapPage } from "@/pages/app/EpicsRoadmapPage";
import { AutomationPage } from "@/pages/app/AutomationPage";
import { EmployeeProfilePage } from "@/pages/employee-self/EmployeeProfilePage";
import { PayslipHistoryPage } from "@/pages/employee-self/PayslipHistoryPage";
import { LeaveManagementPage } from "@/pages/employee-self/LeaveManagementPage";
import { TaxDeclarationPage } from "@/pages/employee-self/TaxDeclarationPage";

const rootRoute = createRootRoute({
  component: () => <Outlet />,
});

function LayoutWrapper() {
  return <AppLayout />;
}

const appRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/app",
  component: LayoutWrapper,
});

const dashboardRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/",
  component: DashboardPage,
});

const profileRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/settings/profile",
  component: ProfilePage,
});

const workspaceSettingsRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/settings/workspace",
  component: WorkspaceSettingsPage,
});

const securityRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/settings/security",
  component: SecurityPage,
});

const appearanceRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/settings/appearance",
  component: AppearancePage,
});

const notificationPrefsRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/settings/notifications",
  component: NotificationPrefsPage,
});

const projectsRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/projects",
  component: ProjectsPage,
});

const spacesRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/spaces",
  component: SpacesPage,
});

const searchRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/search",
  component: SearchPage,
});

const aboutRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/about",
  component: AboutPage,
});

const notificationsRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/notifications",
  component: _NotificationsPage,
});

const pluginsRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/plugins",
  component: PluginsPage,
});

const projectsDetailRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/projects/$projectKey",
  component: ProjectDetailPage,
});

const issueDetailRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/projects/$projectKey/issues/$issueKey",
  component: IssueDetailPage,
});

const boardRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/projects/$projectKey/board",
  component: BoardPage,
});

const backlogRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/projects/$projectKey/backlog",
  component: BacklogPage,
});

const ganttRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/projects/$projectKey/gantt",
  component: GanttPage,
});

const roadmapRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/projects/$projectKey/roadmap",
  component: EpicsRoadmapPage,
});

const automationRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/projects/$projectKey/automation",
  component: AutomationPage,
});

const employeeSelfRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/employee-self",
  component: () => <Outlet />,
});

const employeeProfileRoute = createRoute({
  getParentRoute: () => employeeSelfRoute,
  path: "/profile",
  component: EmployeeProfilePage,
});

const payslipHistoryRoute = createRoute({
  getParentRoute: () => employeeSelfRoute,
  path: "/payslips",
  component: PayslipHistoryPage,
});

const leaveManagementRoute = createRoute({
  getParentRoute: () => employeeSelfRoute,
  path: "/leave",
  component: LeaveManagementPage,
});

const taxDeclarationRoute = createRoute({
  getParentRoute: () => employeeSelfRoute,
  path: "/tax-declarations",
  component: TaxDeclarationPage,
});

const spaceRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/spaces/$spaceKey",
  component: SpacePage,
});

const pageCreateRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/spaces/$spaceKey/page/new",
  component: PageCreatePage,
});

const pageDetailRoute = createRoute({
  getParentRoute: () => appRoute,
  path: "/spaces/$spaceKey/page/$pageId",
  component: PageDetailPage,
});

const routeTree = rootRoute.addChildren([
  createRoute({ getParentRoute: () => rootRoute, path: "/", component: LandingPage }),
  createRoute({ getParentRoute: () => rootRoute, path: "/login", component: LoginPage }),
  createRoute({ getParentRoute: () => rootRoute, path: "/register", component: RegisterPage }),
  createRoute({ getParentRoute: () => rootRoute, path: "/forgot-password", component: ForgotPasswordPage }),
  createRoute({ getParentRoute: () => rootRoute, path: "/accept-invitation/$token", component: AcceptInvitationPage }),
  createRoute({ getParentRoute: () => rootRoute, path: "/onboarding", component: OnboardingPage }),
  createRoute({ getParentRoute: () => rootRoute, path: "/reset-password", component: ResetPasswordPage }),
  appRoute.addChildren([
    dashboardRoute,
    profileRoute,
    workspaceSettingsRoute,
    projectsRoute,
    projectsDetailRoute,
    aboutRoute,
    searchRoute,
    notificationsRoute,
    pluginsRoute,
    securityRoute,
    appearanceRoute,
    notificationPrefsRoute,
    issueDetailRoute,
    boardRoute,
    backlogRoute,
    ganttRoute,
    roadmapRoute,
    automationRoute,
    employeeProfileRoute,
    payslipHistoryRoute,
    leaveManagementRoute,
    taxDeclarationRoute,
    spacesRoute,
    spaceRoute,
    pageCreateRoute,
    pageDetailRoute,
  ]),


]);

export const router = createRouter({
  routeTree,
  defaultPreload: "intent",
  defaultNotFoundComponent: () => LoginPage,
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}