import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';

import '../../data/models/models.dart';
import '../../services/list_export_service.dart';
import '../../services/message_template_service.dart';
import '../../state/session_state.dart';
import '../../utils/whatsapp_launcher.dart';
import '../../widgets/tab_screen_header.dart';

class TenantsScreen extends StatefulWidget {
  const TenantsScreen({super.key});

  @override
  State<TenantsScreen> createState() => _TenantsScreenState();
}

class _TenantsScreenState extends State<TenantsScreen>
    with SingleTickerProviderStateMixin, AutomaticKeepAliveClientMixin {
  late final TabController _tabs;
  final _searchCtrl = TextEditingController();
  List<Map<String, Object?>> _active = [];
  List<dynamic> _allTenants = [];
  List<dynamic> _filteredProfiles = [];
  var _loading = true;
  int? _loadedBranchId;

  @override
  bool get wantKeepAlive => true;

  @override
  void initState() {
    super.initState();
    _tabs = TabController(length: 2, vsync: this);
    _searchCtrl.addListener(_applySearch);
  }

  @override
  void dispose() {
    _tabs.dispose();
    _searchCtrl.dispose();
    super.dispose();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final branchId = context.read<SessionState>().currentBranchId;
    if (branchId != _loadedBranchId) {
      _loadedBranchId = branchId;
      _load();
    }
  }

  void _applySearch() {
    final q = _searchCtrl.text.trim().toLowerCase();
    if (q.isEmpty) {
      setState(() => _filteredProfiles = _allTenants);
      return;
    }
    setState(() {
      _filteredProfiles = _allTenants.where((t) {
        return t.fullName.toLowerCase().contains(q) ||
            t.phone.contains(q) ||
            (t.idNumber?.toLowerCase().contains(q) ?? false);
      }).toList();
    });
  }

  List<Map<String, Object?>> get _filteredActive {
    final q = _searchCtrl.text.trim().toLowerCase();
    if (q.isEmpty) return _active;
    return _active.where((row) {
      final name = (row['full_name'] as String).toLowerCase();
      final phone = row['phone'] as String;
      return name.contains(q) || phone.contains(q);
    }).toList();
  }

  Future<void> _load() async {
    final session = context.read<SessionState>();
    final branchId = session.currentBranchId;
    if (branchId == null) {
      if (!mounted) return;
      setState(() {
        _active = [];
        _allTenants = [];
        _loading = false;
      });
      return;
    }
    setState(() => _loading = true);
    final rows = await session.repository.activeAssignmentsInBranch(branchId);
    final tenants = await session.repository.listTenants();
    if (!mounted) return;
    setState(() {
      _active = rows;
      _allTenants = tenants;
      _filteredProfiles = tenants;
      _loading = false;
    });
    _applySearch();
  }

  Future<void> _exportActiveTenants() async {
    final session = context.read<SessionState>();
    final branchId = session.currentBranchId;
    if (branchId == null) return;
    final rows = await session.repository.branchActiveTenantsExportRows(branchId);
    await ListExportService.shareCsv(
      fileName: 'active-tenants-${session.currentBranch?.name ?? 'branch'}',
      shareSubject: 'Active tenants',
      headers: const [
        'Name',
        'Phone',
        'ID type',
        'ID number',
        'Work company',
        'Room',
        'Bed',
        'Monthly rent',
        'Check-in',
        'Status',
      ],
      rows: [
        for (final r in rows)
          [
            r['full_name'],
            r['phone'],
            r['id_type'],
            r['id_number'],
            r['work_company'],
            r['room_number'],
            r['bed_code'],
            r['monthly_rent'],
            r['check_in_date'],
            r['status'],
          ],
      ],
    );
  }

  Future<void> _exportAllProfiles() async {
    final session = context.read<SessionState>();
    final rows = await session.repository.allTenantsExportRows();
    await ListExportService.shareCsv(
      fileName: 'tenant-profiles',
      shareSubject: 'All tenant profiles',
      headers: const [
        'Name',
        'Phone',
        'ID type',
        'ID number',
        'DOB',
        'Work company',
        'Permanent address',
        'Created',
        'Current room',
        'Current bed',
        'Assignment status',
      ],
      rows: [
        for (final r in rows)
          [
            r['full_name'],
            r['phone'],
            r['id_type'],
            r['id_number'],
            r['dob'],
            r['work_company'],
            r['permanent_address'],
            r['created_at'],
            r['room_number'],
            r['bed_code'],
            r['assignment_status'],
          ],
      ],
    );
  }

  Future<void> _whatsappRentReminder(Map<String, Object?> row) async {
    final session = context.read<SessionState>();
    final branchId = session.currentBranchId!;
    final ledgers = await session.repository.currentMonthLedgerForBranch(
      branchId,
      statusFilter: 'unpaid',
    );
    final match = ledgers.where((l) => l['full_name'] == row['full_name']);
    final period = DateFormat('yyyy-MM').format(DateTime.now());
    final due = match.isNotEmpty
        ? ((match.first['due_amount'] as num) - (match.first['received_amount'] as num)).toDouble()
        : (row['monthly_rent'] as num).toDouble();
    final svc = MessageTemplateService();
    final msg = await svc.rentReminderMessage(
      tenantName: row['full_name'] as String,
      roomLabel: '${row['room_number']}/${row['bed_code']}',
      amountDue: due,
      periodLabel: period,
      companyName: session.settings?.companyName,
    );
    final opened = await openWhatsAppChat(phone: row['phone'] as String, message: msg);
    if (!opened && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Could not open WhatsApp.')),
      );
    }
  }

  Future<void> _whatsappBirthday(Map<String, Object?> row) async {
    final session = context.read<SessionState>();
    final tenantId = row['tenant_id'] as int;
    final tenant = await session.repository.getTenant(tenantId);
    final svc = MessageTemplateService();
    final msg = await svc.birthdayMessage(
      tenantName: row['full_name'] as String,
      companyName: session.settings?.companyName,
    );
    await openWhatsAppChat(phone: row['phone'] as String, message: msg);
    if (tenant != null && !MessageTemplateService.isBirthdayToday(tenant.dob) && mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Note: today is not their stored DOB.')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    super.build(context);
    final session = context.watch<SessionState>();
    final pgLabel = session.currentBranch?.pgType.label;

    return Scaffold(
      backgroundColor: Colors.transparent,
      body: Column(
        children: [
          if (pgLabel != null)
            MaterialBanner(
              content: Text('Branch type: $pgLabel'),
              actions: [TextButton(onPressed: () => context.go('/settings'), child: const Text('Change'))],
            ),
          TabScreenHeader(
            primaryLabel: 'Add tenant',
            onPrimary: () async {
              await context.push('/tenants/add');
              if (mounted) await _load();
            },
            exportTooltip: 'Export tenants (CSV)',
            exportActions: [
              TabExportAction(label: 'Active tenants (this branch)', onExport: _exportActiveTenants),
              TabExportAction(label: 'All profiles', onExport: _exportAllProfiles),
            ],
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(12, 0, 12, 0),
            child: TextField(
              controller: _searchCtrl,
              decoration: const InputDecoration(
                prefixIcon: Icon(Icons.search),
                hintText: 'Search name, phone, ID…',
                border: OutlineInputBorder(),
                isDense: true,
              ),
            ),
          ),
          TabBar(
            controller: _tabs,
            tabs: const [
              Tab(text: 'Active'),
              Tab(text: 'All profiles'),
            ],
          ),
          Expanded(
            child: _loading
                ? const Center(child: CircularProgressIndicator())
                : TabBarView(
                    controller: _tabs,
                    children: [
                      RefreshIndicator(
                        onRefresh: _load,
                        child: _filteredActive.isEmpty
                            ? ListView(
                                key: const PageStorageKey<String>('tenants_active_empty'),
                                children: const [
                                  SizedBox(height: 120),
                                  Center(child: Text('No matching active tenants.')),
                                ],
                              )
                            : ListView.builder(
                                key: const PageStorageKey<String>('tenants_active_list'),
                                padding: const EdgeInsets.only(bottom: 24),
                                itemCount: _filteredActive.length,
                                itemBuilder: (context, i) {
                                  final row = _filteredActive[i];
                                  return ListTile(
                                    title: Text(row['full_name'] as String),
                                    subtitle: Text(
                                      'Room ${row['room_number']} · Bed ${row['bed_code']} · '
                                      '₹${(row['monthly_rent'] as num).toStringAsFixed(0)}/mo',
                                    ),
                                    onTap: () => context.push('/tenants/detail/${row['id']}'),
                                    trailing: Row(
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        IconButton(
                                          icon: const Icon(Icons.cake_outlined),
                                          tooltip: 'Birthday WhatsApp',
                                          onPressed: () => _whatsappBirthday(row),
                                        ),
                                        IconButton(
                                          icon: const Icon(Icons.chat_outlined),
                                          onPressed: () => _whatsappRentReminder(row),
                                        ),
                                      ],
                                    ),
                                  );
                                },
                              ),
                      ),
                      RefreshIndicator(
                        onRefresh: _load,
                        child: _filteredProfiles.isEmpty
                            ? ListView(
                                key: const PageStorageKey<String>('tenants_profiles_empty'),
                                children: const [
                                  SizedBox(height: 120),
                                  Center(child: Text('No tenant profiles match search.')),
                                ],
                              )
                            : ListView.builder(
                                key: const PageStorageKey<String>('tenants_profiles_list'),
                                padding: const EdgeInsets.only(bottom: 24),
                                itemCount: _filteredProfiles.length,
                                itemBuilder: (context, i) {
                                  final t = _filteredProfiles[i];
                                  return ListTile(
                                    title: Text(t.fullName),
                                    subtitle: Text(
                                      '${t.phone}'
                                      '${t.idNumber != null ? ' · ${t.idType}: ${t.idNumber}' : ''}',
                                    ),
                                  );
                                },
                              ),
                      ),
                    ],
                  ),
          ),
        ],
      ),
    );
  }
}
