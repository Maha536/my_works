import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:provider/provider.dart';

import '../../state/session_state.dart';

Future<bool> showAddExpenseDialog(BuildContext context, {required int branchId}) async {
  final session = context.read<SessionState>();
  final categories = await session.repository.listExpenseCategories();
  if (categories.isEmpty) return false;
  if (!context.mounted) return false;

  var categoryId = categories.first.id;
  final amountCtrl = TextEditingController();
  final noteCtrl = TextEditingController();
  final dateCtrl = TextEditingController(
    text: DateFormat('yyyy-MM-dd').format(DateTime.now()),
  );

  final ok = await showDialog<bool>(
    context: context,
    builder: (context) => StatefulBuilder(
      builder: (context, setLocal) => AlertDialog(
        title: const Text('Add expense'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            DropdownButtonFormField<int>(
              initialValue: categoryId,
              items: [
                for (final c in categories)
                  DropdownMenuItem(value: c.id, child: Text(c.name)),
              ],
              onChanged: (v) => setLocal(() => categoryId = v ?? categoryId),
            ),
            TextField(
              controller: amountCtrl,
              keyboardType: TextInputType.number,
              decoration: const InputDecoration(labelText: 'Amount (INR)'),
            ),
            TextField(
              controller: dateCtrl,
              decoration: const InputDecoration(labelText: 'Date yyyy-MM-dd'),
            ),
            TextField(
              controller: noteCtrl,
              decoration: const InputDecoration(labelText: 'Note'),
            ),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Cancel')),
          FilledButton(onPressed: () => Navigator.pop(context, true), child: const Text('Save')),
        ],
      ),
    ),
  );

  if (ok != true) return false;
  await session.repository.insertExpense(
    branchId: branchId,
    categoryId: categoryId,
    date: DateTime.tryParse(dateCtrl.text) ?? DateTime.now(),
    amount: double.tryParse(amountCtrl.text) ?? 0,
    note: noteCtrl.text.trim().isEmpty ? null : noteCtrl.text.trim(),
  );
  return true;
}
