import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'features/finances/finances_screen.dart';
import 'features/onboarding/setup_wizard_screen.dart';
import 'features/reports/reports_screen.dart';
import 'features/rooms/add_room_sheet.dart';
import 'features/rooms/rooms_screen.dart';
import 'features/shell/main_shell.dart';
import 'features/tenants/add_tenant_flow_screen.dart';
import 'features/tenants/tenant_detail_screen.dart';
import 'features/tenants/tenants_screen.dart';
import 'features/settings/settings_screen.dart';
import 'state/session_state.dart';

GoRouter createRouter(SessionState session) {
  return GoRouter(
    refreshListenable: session,
    initialLocation: '/',
    redirect: (context, state) {
      if (!session.ready) return null;
      final onOnboarding = state.matchedLocation == '/onboarding';
      if (!session.onboardingComplete && !onOnboarding) {
        return '/onboarding';
      }
      if (session.onboardingComplete && onOnboarding) {
        return '/';
      }
      return null;
    },
    routes: [
      GoRoute(
        path: '/onboarding',
        builder: (context, state) => const SetupWizardScreen(),
      ),
      StatefulShellRoute.indexedStack(
        builder: (context, state, navigationShell) =>
            MainShell(navigationShell: navigationShell),
        branches: [
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/',
                builder: (context, state) => const MainShellDashboard(),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/rooms',
                builder: (context, state) => const RoomsScreen(),
                routes: [
                  GoRoute(
                    path: 'add',
                    builder: (context, state) => const AddRoomSheetWrapper(),
                  ),
                  GoRoute(
                    path: 'tenant/:assignmentId',
                    builder: (context, state) => TenantDetailScreen(
                      assignmentId: int.parse(state.pathParameters['assignmentId']!),
                    ),
                  ),
                ],
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/tenants',
                builder: (context, state) => const TenantsScreen(),
                routes: [
                  GoRoute(
                    path: 'add',
                    builder: (context, state) => const AddTenantFlowScreen(),
                  ),
                  GoRoute(
                    path: 'assign',
                    redirect: (context, state) => '/tenants/add',
                  ),
                  GoRoute(
                    path: 'detail/:assignmentId',
                    builder: (context, state) => TenantDetailScreen(
                      assignmentId: int.parse(state.pathParameters['assignmentId']!),
                    ),
                  ),
                ],
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/finances',
                builder: (context, state) => const FinancesScreen(),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/reports',
                builder: (context, state) => const ReportsScreen(),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/settings',
                builder: (context, state) => const SettingsScreen(),
              ),
            ],
          ),
        ],
      ),
    ],
  );
}

/// Dashboard tab content lives in shell file; re-export placeholder.
class MainShellDashboard extends StatelessWidget {
  const MainShellDashboard({super.key});

  @override
  Widget build(BuildContext context) {
    return const MainShellDashboardBody();
  }
}
