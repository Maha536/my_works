import 'package:flutter/foundation.dart';

import '../data/models/models.dart';
import '../data/repositories/homestay_repository.dart';
import '../services/message_template_service.dart';

class SessionState extends ChangeNotifier {
  SessionState({HomestayRepository? repository})
      : _repository = repository ?? HomestayRepository();

  final HomestayRepository _repository;

  bool _ready = false;
  bool _onboardingComplete = false;
  List<Branch> _branches = [];
  int? _currentBranchId;
  CompanySettings? _settings;

  bool get ready => _ready;
  bool get onboardingComplete => _onboardingComplete;
  List<Branch> get branches => _branches;
  int? get currentBranchId => _currentBranchId;
  CompanySettings? get settings => _settings;

  Branch? get currentBranch {
    if (_currentBranchId == null) return null;
    try {
      return _branches.firstWhere((b) => b.id == _currentBranchId);
    } catch (_) {
      return null;
    }
  }

  HomestayRepository get repository => _repository;

  Future<void> bootstrap() async {
    await MessageTemplateService().seedDefaultsIfNeeded();
    _settings = await _repository.getCompanySettings();
    _onboardingComplete = _settings?.onboardingComplete ?? false;
    if (_onboardingComplete) {
      await refreshBranches();
    }
    _ready = true;
    notifyListeners();
  }

  Future<void> refreshBranches() async {
    _branches = await _repository.listBranches();
    if (_branches.isEmpty) {
      _currentBranchId = null;
    } else if (_currentBranchId == null ||
        !_branches.any((b) => b.id == _currentBranchId)) {
      _currentBranchId = _branches.first.id;
    }
    notifyListeners();
  }

  void setCurrentBranch(int branchId) {
    _currentBranchId = branchId;
    notifyListeners();
  }

  Future<void> markOnboardingDone() async {
    _settings = await _repository.getCompanySettings();
    _onboardingComplete = _settings?.onboardingComplete ?? true;
    await refreshBranches();
  }
}
