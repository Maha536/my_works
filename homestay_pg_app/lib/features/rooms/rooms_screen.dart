import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';

import '../../data/models/models.dart';
import '../../services/list_export_service.dart';
import '../../state/session_state.dart';
import '../../theme/glass_theme.dart';
import '../../widgets/tab_screen_header.dart';

class RoomsScreen extends StatefulWidget {
  const RoomsScreen({super.key});

  @override
  State<RoomsScreen> createState() => _RoomsScreenState();
}

class _RoomsScreenState extends State<RoomsScreen> with AutomaticKeepAliveClientMixin {
  List<Room> _rooms = [];
  final Map<int, List<Bed>> _bedsByRoom = {};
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
      if (!mounted) return;
      setState(() {
        _rooms = [];
        _loading = false;
      });
      return;
    }
    setState(() => _loading = true);
    final rooms = await session.repository.listRooms(branchId);
    final bedsMap = <int, List<Bed>>{};
    for (final room in rooms) {
      bedsMap[room.id] = await session.repository.listBedsForRoom(room.id);
    }
    if (!mounted) return;
    setState(() {
      _rooms = rooms;
      _bedsByRoom
        ..clear()
        ..addAll(bedsMap);
      _loading = false;
    });
  }

  Future<void> _exportRooms() async {
    final session = context.read<SessionState>();
    final branchId = session.currentBranchId;
    if (branchId == null) return;
    final rows = await session.repository.branchRoomsInventoryRows(branchId);
    await ListExportService.shareCsv(
      fileName: 'rooms-${session.currentBranch?.name ?? 'branch'}',
      shareSubject: 'Rooms inventory',
      headers: const [
        'Floor',
        'Room',
        'Sharing',
        'Base rent',
        'Bed',
        'Bed status',
        'Tenant',
        'Phone',
        'Monthly rent',
        'Assignment status',
      ],
      rows: [
        for (final r in rows)
          [
            r['floor_label'],
            r['room_number'],
            r['sharing_type'],
            r['base_rent'],
            r['bed_code'],
            r['bed_status'],
            r['tenant_name'],
            r['tenant_phone'],
            r['monthly_rent'],
            r['assignment_status'],
          ],
      ],
    );
  }

  Future<void> _openBed(Bed bed) async {
    if (bed.status == BedStatus.vacant) return;

    final session = context.read<SessionState>();
    final assignment = await session.repository.activeAssignmentForBed(bed.id);
    if (!mounted) return;
    if (assignment != null) {
      await context.push('/rooms/tenant/${assignment.id}');
      return;
    }
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('No tenant record linked to this bed.')),
    );
  }

  String _statusLabel(BedStatus s) => switch (s) {
        BedStatus.occupied => 'Occupied',
        BedStatus.reserved => 'Reserved',
        BedStatus.noticePeriod => 'Notice',
        BedStatus.vacant => 'Vacant',
      };

  Map<String, List<Room>> _groupByFloor() {
    final map = <String, List<Room>>{};
    for (final room in _rooms) {
      final floor = (room.floorLabel == null || room.floorLabel!.trim().isEmpty)
          ? 'Unassigned floor'
          : room.floorLabel!.trim();
      map.putIfAbsent(floor, () => []).add(room);
    }
    final keys = map.keys.toList()..sort();
    return {for (final k in keys) k: map[k]!};
  }

  @override
  Widget build(BuildContext context) {
    super.build(context);
    final byFloor = _groupByFloor();

    return Scaffold(
      backgroundColor: Colors.transparent,
      body: Column(
        children: [
          TabScreenHeader(
            primaryLabel: 'Add room',
            onPrimary: () async {
              await context.push('/rooms/add');
              if (mounted) await _load();
            },
            onExport: _exportRooms,
            exportTooltip: 'Export rooms (CSV)',
          ),
          Expanded(
            child: _loading
                ? const Center(child: CircularProgressIndicator())
                : RefreshIndicator(
                    onRefresh: _load,
                    child: _rooms.isEmpty
                        ? ListView(
                            key: const PageStorageKey<String>('rooms_empty'),
                            children: const [
                              SizedBox(height: 120),
                              Center(child: Text('No rooms yet. Tap Add room above.')),
                            ],
                          )
                        : ListView.builder(
                            key: const PageStorageKey<String>('rooms_list'),
                            padding: const EdgeInsets.fromLTRB(12, 0, 12, 88),
                            itemCount: byFloor.length,
                            itemBuilder: (context, floorIndex) {
                              final floor = byFloor.keys.elementAt(floorIndex);
                              final floorRooms = byFloor[floor]!;
                              return GlassPanel(
                                key: PageStorageKey<String>('floor-$floor'),
                                margin: const EdgeInsets.only(bottom: 12),
                                padding: EdgeInsets.zero,
                                child: ExpansionTile(
                                  initiallyExpanded: true,
                                  leading: const Icon(Icons.layers_outlined),
                                  title: Text('Floor: $floor'),
                                  subtitle: Text('${floorRooms.length} room(s)'),
                                  children: [
                                    for (final room in floorRooms)
                                      ExpansionTile(
                                        key: PageStorageKey<String>(
                                          'room-${room.id}',
                                        ),
                                        tilePadding: const EdgeInsets.symmetric(horizontal: 8),
                                        title: Text('Room ${room.roomNumber}'),
                                        subtitle: Text(
                                          '${room.sharingType}-sharing · Base ₹${room.baseRent.toStringAsFixed(0)}',
                                        ),
                                        children: [
                                          for (final bed in _bedsByRoom[room.id] ?? [])
                                            ListTile(
                                              dense: true,
                                              leading: const Icon(Icons.bed_outlined),
                                              title: Text('Bed ${bed.bedCode}'),
                                              trailing: Text(_statusLabel(bed.status)),
                                              onTap: bed.status == BedStatus.vacant
                                                  ? null
                                                  : () => _openBed(bed),
                                            ),
                                        ],
                                      ),
                                  ],
                                ),
                              );
                            },
                          ),
                  ),
          ),
        ],
      ),
    );
  }
}
