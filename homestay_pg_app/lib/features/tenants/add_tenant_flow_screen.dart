import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';

import '../../state/session_state.dart';

class AddTenantFlowScreen extends StatefulWidget {
  const AddTenantFlowScreen({super.key});

  @override
  State<AddTenantFlowScreen> createState() => _AddTenantFlowScreenState();
}

class _AddTenantFlowScreenState extends State<AddTenantFlowScreen> {
  final _name = TextEditingController();
  final _phone = TextEditingController();
  final _monthlyRent = TextEditingController();
  final _deposit = TextEditingController(text: '0');
  final _firstMonth = TextEditingController();
  final _dob = TextEditingController();
  final _address = TextEditingController();
  final _idType = TextEditingController(text: 'Aadhaar');
  final _idNumber = TextEditingController();
  final _workCompany = TextEditingController();
  final _workAddress = TextEditingController();

  List<Map<String, Object?>> _vacantBeds = [];
  int? _selectedBedId;
  int? _existingTenantId;
  var _loading = true;
  var _saving = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _loadBeds());
  }

  @override
  void dispose() {
    _name.dispose();
    _phone.dispose();
    _monthlyRent.dispose();
    _deposit.dispose();
    _firstMonth.dispose();
    _dob.dispose();
    _address.dispose();
    _idType.dispose();
    _idNumber.dispose();
    _workCompany.dispose();
    _workAddress.dispose();
    super.dispose();
  }

  Future<void> _loadBeds() async {
    final session = context.read<SessionState>();
    final branchId = session.currentBranchId;
    if (branchId == null) {
      setState(() => _loading = false);
      return;
    }
    final beds = await session.repository.listBedsWithRoomForBranch(branchId);
    final vacant = beds.where((b) => b['status'] == 'vacant').toList();
    if (!mounted) return;
    setState(() {
      _vacantBeds = vacant;
      _loading = false;
    });
  }

  Future<void> _save() async {
    final session = context.read<SessionState>();
    final branchId = session.currentBranchId;
    final bedId = _selectedBedId;
    if (branchId == null || bedId == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Select a vacant bed.')),
      );
      return;
    }
    final monthly = double.tryParse(_monthlyRent.text) ?? 0;
    final deposit = double.tryParse(_deposit.text) ?? 0;
    final firstMonth = double.tryParse(_firstMonth.text) ?? monthly;
    if (_name.text.trim().isEmpty || _phone.text.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Name and phone are required.')),
      );
      return;
    }

    setState(() => _saving = true);
    final dob = DateTime.tryParse(_dob.text.trim());
    Map<String, Object?> profileFields = {
      'full_name': _name.text.trim(),
      'phone': _phone.text.trim(),
      'dob': dob?.toIso8601String().substring(0, 10),
      'permanent_address': _address.text.trim().isEmpty ? null : _address.text.trim(),
      'id_type': _idType.text.trim().isEmpty ? null : _idType.text.trim(),
      'id_number': _idNumber.text.trim().isEmpty ? null : _idNumber.text.trim(),
      'work_company': _workCompany.text.trim().isEmpty ? null : _workCompany.text.trim(),
      'work_address': _workAddress.text.trim().isEmpty ? null : _workAddress.text.trim(),
    };
    final tenantId = _existingTenantId ??
        await session.repository.insertTenant(
          fullName: _name.text.trim(),
          phone: _phone.text.trim(),
          dob: dob,
          permanentAddress: _address.text.trim().isEmpty ? null : _address.text.trim(),
          idType: _idType.text.trim().isEmpty ? null : _idType.text.trim(),
          idNumber: _idNumber.text.trim().isEmpty ? null : _idNumber.text.trim(),
          workCompany: _workCompany.text.trim().isEmpty ? null : _workCompany.text.trim(),
          workAddress: _workAddress.text.trim().isEmpty ? null : _workAddress.text.trim(),
        );
    if (_existingTenantId != null) {
      await session.repository.updateTenantProfile(_existingTenantId!, profileFields);
    }
    await session.repository.createAssignment(
      tenantId: tenantId,
      bedId: bedId,
      branchId: branchId,
      monthlyRent: monthly,
      depositPaid: deposit,
      checkInDate: DateTime.now(),
      firstMonthDue: firstMonth,
    );
    if (!mounted) return;
    context.pop();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Assign tenant')),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : ListView(
              padding: const EdgeInsets.all(16),
              children: [
                TextField(
                  controller: _name,
                  decoration: const InputDecoration(
                    labelText: 'Full name',
                    border: OutlineInputBorder(),
                  ),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: _phone,
                  keyboardType: TextInputType.phone,
                  decoration: InputDecoration(
                    labelText: 'Phone (WhatsApp)',
                    border: const OutlineInputBorder(),
                    suffixIcon: IconButton(
                      icon: const Icon(Icons.search),
                      onPressed: () async {
                        final session = context.read<SessionState>();
                        final found = await session.repository.findTenantByPhone(_phone.text);
                        if (!mounted) return;
                        if (found == null) {
                          ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(content: Text('No existing profile — creating new.')),
                          );
                          setState(() => _existingTenantId = null);
                        } else {
                          setState(() {
                            _existingTenantId = found.id;
                            _name.text = found.fullName;
                          });
                          ScaffoldMessenger.of(context).showSnackBar(
                            SnackBar(content: Text('Reusing profile: ${found.fullName}')),
                          );
                        }
                      },
                    ),
                  ),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: _dob,
                  decoration: const InputDecoration(
                    labelText: 'Date of birth (yyyy-MM-dd)',
                    border: OutlineInputBorder(),
                  ),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: _address,
                  decoration: const InputDecoration(
                    labelText: 'Permanent address',
                    border: OutlineInputBorder(),
                  ),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: _idType,
                  decoration: const InputDecoration(
                    labelText: 'ID type',
                    border: OutlineInputBorder(),
                  ),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: _idNumber,
                  decoration: const InputDecoration(
                    labelText: 'ID number',
                    border: OutlineInputBorder(),
                  ),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: _workCompany,
                  decoration: const InputDecoration(
                    labelText: 'Workplace / company name',
                    border: OutlineInputBorder(),
                  ),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: _workAddress,
                  decoration: const InputDecoration(
                    labelText: 'Workplace address',
                    border: OutlineInputBorder(),
                  ),
                ),
                const SizedBox(height: 12),
                DropdownButtonFormField<int>(
                  initialValue: _selectedBedId,
                  decoration: const InputDecoration(
                    labelText: 'Vacant bed',
                    border: OutlineInputBorder(),
                  ),
                  items: [
                    for (final b in _vacantBeds)
                      DropdownMenuItem(
                        value: b['bed_id'] as int,
                        child: Text(
                          'Room ${b['room_number']} · Bed ${b['bed_code']}',
                        ),
                      ),
                  ],
                  onChanged: (id) {
                    setState(() => _selectedBedId = id);
                    if (id != null) {
                      final bed = _vacantBeds.firstWhere((e) => e['bed_id'] == id);
                      final base = (bed['base_rent'] as num).toDouble();
                      if (_monthlyRent.text.isEmpty) {
                        _monthlyRent.text = base.toStringAsFixed(0);
                      }
                      if (_firstMonth.text.isEmpty) {
                        _firstMonth.text = base.toStringAsFixed(0);
                      }
                    }
                  },
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: _monthlyRent,
                  keyboardType: TextInputType.number,
                  decoration: const InputDecoration(
                    labelText: 'Monthly rent',
                    border: OutlineInputBorder(),
                  ),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: _firstMonth,
                  keyboardType: TextInputType.number,
                  decoration: const InputDecoration(
                    labelText: 'First month due (custom)',
                    border: OutlineInputBorder(),
                  ),
                ),
                const SizedBox(height: 12),
                TextField(
                  controller: _deposit,
                  keyboardType: TextInputType.number,
                  decoration: const InputDecoration(
                    labelText: 'Security deposit received',
                    border: OutlineInputBorder(),
                  ),
                ),
                const SizedBox(height: 24),
                FilledButton(
                  onPressed: _saving || _vacantBeds.isEmpty ? null : _save,
                  child: _saving
                      ? const SizedBox(
                          width: 22,
                          height: 22,
                          child: CircularProgressIndicator(strokeWidth: 2),
                        )
                      : const Text('Check in'),
                ),
                if (_vacantBeds.isEmpty)
                  const Padding(
                    padding: EdgeInsets.only(top: 12),
                    child: Text('No vacant beds. Add a room first.'),
                  ),
              ],
            ),
    );
  }
}
