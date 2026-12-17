import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';

import '../../config/brand_config.dart';
import '../../data/repositories/homestay_repository.dart';
import '../../state/session_state.dart';
import '../../theme/glass_theme.dart';
import '../dashboard/dashboard_screen.dart';

class MainShell extends StatelessWidget {
  const MainShell({super.key, required this.navigationShell});

  final StatefulNavigationShell navigationShell;

  @override
  Widget build(BuildContext context) {
    final session = context.watch<SessionState>();
    return Scaffold(
      backgroundColor: Colors.transparent,
      extendBody: true,
      appBar: GlassAppBar(
        title: Text(BrandConfig.current.appName),
        actions: [
          if (session.branches.isNotEmpty)
            Padding(
              padding: const EdgeInsets.only(right: 12),
              child: GlassPanel(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                borderRadius: 14,
                opacity: 0.14,
                child: DropdownButtonHideUnderline(
                  child: DropdownButton<int>(
                    dropdownColor: const Color(0xFF1E293B),
                    value: session.currentBranchId,
                    items: [
                      for (final b in session.branches)
                        DropdownMenuItem(value: b.id, child: Text(b.name)),
                    ],
                    onChanged: (id) {
                      if (id != null) session.setCurrentBranch(id);
                    },
                  ),
                ),
              ),
            ),
        ],
      ),
      body: navigationShell,
      bottomNavigationBar: GlassNavigationBar(
        selectedIndex: navigationShell.currentIndex,
        onDestinationSelected: navigationShell.goBranch,
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.dashboard_outlined),
            selectedIcon: Icon(Icons.dashboard),
            label: 'Overview',
          ),
          NavigationDestination(
            icon: Icon(Icons.meeting_room_outlined),
            selectedIcon: Icon(Icons.meeting_room),
            label: 'Rooms',
          ),
          NavigationDestination(
            icon: Icon(Icons.people_outline),
            selectedIcon: Icon(Icons.people),
            label: 'Tenants',
          ),
          NavigationDestination(
            icon: Icon(Icons.payments_outlined),
            selectedIcon: Icon(Icons.payments),
            label: 'Finances',
          ),
          NavigationDestination(
            icon: Icon(Icons.assessment_outlined),
            selectedIcon: Icon(Icons.assessment),
            label: 'Reports',
          ),
          NavigationDestination(
            icon: Icon(Icons.settings_outlined),
            selectedIcon: Icon(Icons.settings),
            label: 'Settings',
          ),
        ],
      ),
    );
  }
}

class MainShellDashboardBody extends StatefulWidget {
  const MainShellDashboardBody({super.key});

  @override
  State<MainShellDashboardBody> createState() => _MainShellDashboardBodyState();
}

class _MainShellDashboardBodyState extends State<MainShellDashboardBody>
    with AutomaticKeepAliveClientMixin {
  DashboardStats? _stats;
  List<Map<String, Object?>> _pipeline = [];
  var _loading = true;
  int? _loadedBranchId;

  @override
  bool get wantKeepAlive => true;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final branchId = context.read<SessionState>().currentBranchId;
    if (branchId != _loadedBranchId) {
      _loadedBranchId = branchId;
      _load();
    }
  }

  Future<void> _load() async {
    final session = context.read<SessionState>();
    final branchId = session.currentBranchId;
    if (branchId == null) {
      setState(() {
        _stats = null;
        _loading = false;
      });
      return;
    }
    await session.repository.syncMonthlyLedgersForBranch(branchId);
    final stats = await session.repository.dashboardForBranch(branchId);
    final pipeline = await session.repository.vacancyPipeline(branchId);
    if (!mounted) return;
    setState(() {
      _stats = stats;
      _pipeline = pipeline;
      _loading = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    super.build(context);
    final session = context.watch<SessionState>();
    if (_loading) {
      return const Center(child: CircularProgressIndicator());
    }
    return DashboardScreen(
      companyName: session.settings?.companyName ?? BrandConfig.current.companyDisplayName,
      branchName: session.currentBranch?.name ?? '—',
      stats: _stats,
      pipeline: _pipeline,
      onRefresh: () async {
        setState(() => _loading = true);
        await _load();
      },
    );
  }
}
