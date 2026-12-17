import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:provider/provider.dart';

import '../../state/session_state.dart';

class AddRoomSheetWrapper extends StatefulWidget {
  const AddRoomSheetWrapper({super.key});

  @override
  State<AddRoomSheetWrapper> createState() => _AddRoomSheetWrapperState();
}

class _AddRoomSheetWrapperState extends State<AddRoomSheetWrapper> {
  final _roomNumber = TextEditingController();
  final _floor = TextEditingController();
  final _baseRent = TextEditingController(text: '8000');
  var _sharing = 2;
  var _saving = false;

  @override
  void dispose() {
    _roomNumber.dispose();
    _floor.dispose();
    _baseRent.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    final session = context.read<SessionState>();
    final branchId = session.currentBranchId;
    if (branchId == null) return;
    if (_roomNumber.text.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Room number is required.')),
      );
      return;
    }
    final rent = double.tryParse(_baseRent.text) ?? 0;
    setState(() => _saving = true);
    await session.repository.insertRoom(
      branchId: branchId,
      roomNumber: _roomNumber.text.trim(),
      floorLabel: _floor.text.trim().isEmpty ? null : _floor.text.trim(),
      sharingType: _sharing,
      baseRent: rent,
    );
    if (!mounted) return;
    context.pop();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Add room')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          TextField(
            controller: _roomNumber,
            decoration: const InputDecoration(
              labelText: 'Room number',
              border: OutlineInputBorder(),
            ),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _floor,
            decoration: const InputDecoration(
              labelText: 'Floor (optional)',
              border: OutlineInputBorder(),
            ),
          ),
          const SizedBox(height: 12),
          TextField(
            controller: _baseRent,
            keyboardType: TextInputType.number,
            decoration: const InputDecoration(
              labelText: 'Base rent (default per bed)',
              border: OutlineInputBorder(),
            ),
          ),
          const SizedBox(height: 12),
          DropdownButtonFormField<int>(
            initialValue: _sharing,
            decoration: const InputDecoration(
              labelText: 'Sharing type',
              border: OutlineInputBorder(),
            ),
            items: const [
              DropdownMenuItem(value: 1, child: Text('1-sharing')),
              DropdownMenuItem(value: 2, child: Text('2-sharing')),
              DropdownMenuItem(value: 3, child: Text('3-sharing')),
              DropdownMenuItem(value: 4, child: Text('4-sharing')),
            ],
            onChanged: (v) => setState(() => _sharing = v ?? 2),
          ),
          const SizedBox(height: 24),
          FilledButton(
            onPressed: _saving ? null : _save,
            child: _saving
                ? const SizedBox(
                    height: 22,
                    width: 22,
                    child: CircularProgressIndicator(strokeWidth: 2),
                  )
                : const Text('Save room & beds'),
          ),
        ],
      ),
    );
  }
}
