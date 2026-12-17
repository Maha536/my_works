import 'package:flutter/material.dart';

import '../theme/glass_theme.dart';

class TabExportAction {
  const TabExportAction({required this.label, required this.onExport});

  final String label;
  final VoidCallback onExport;
}

/// Primary action + export for tab screens (Rooms, Tenants).
class TabScreenHeader extends StatelessWidget {
  const TabScreenHeader({
    super.key,
    required this.primaryLabel,
    required this.onPrimary,
    this.onExport,
    this.exportActions,
    this.exportTooltip = 'Export CSV',
  });

  final String primaryLabel;
  final VoidCallback onPrimary;
  final VoidCallback? onExport;
  final List<TabExportAction>? exportActions;
  final String exportTooltip;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(12, 8, 12, 4),
      child: Row(
        children: [
          FilledButton.icon(
            onPressed: onPrimary,
            icon: const Icon(Icons.add, size: 20),
            label: Text(primaryLabel),
          ),
          const Spacer(),
          GlassPanel(
            padding: EdgeInsets.zero,
            borderRadius: 14,
            opacity: 0.14,
            child: exportActions != null && exportActions!.isNotEmpty
                ? PopupMenuButton<int>(
                    tooltip: exportTooltip,
                    icon: const Icon(Icons.ios_share_outlined),
                    onSelected: (i) => exportActions![i].onExport(),
                    itemBuilder: (context) => [
                      for (var i = 0; i < exportActions!.length; i++)
                        PopupMenuItem(
                          value: i,
                          child: Text(exportActions![i].label),
                        ),
                    ],
                  )
                : IconButton(
                    tooltip: exportTooltip,
                    onPressed: onExport,
                    icon: const Icon(Icons.ios_share_outlined),
                  ),
          ),
        ],
      ),
    );
  }
}
