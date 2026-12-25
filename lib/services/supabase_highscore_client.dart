import 'package:fifflar_uffe/services/highscore_client.dart';
import 'package:fifflar_uffe/supabase_schema.g.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

class SupabaseHighscoreClient implements HighscoreClient {
  SupabaseHighscoreClient({
    this.url = 'https://vkpjhhqimxlderiyrlpi.supabase.co',
    this.publishableKey = 'sb_publishable_pvtmfN8xlk2JLZZDHxB6IQ_0tXHmtks',
    this.requestTimeout = const Duration(seconds: 8),
  });

  final String url;
  final String publishableKey;
  final Duration requestTimeout;

  Future<SupabaseClient>? _client;

  Future<SupabaseClient> _ensureClient() {
    final pending = _client ??= _initialize().onError<Object>((error, stack) {
      _client = null;
      throw HighscoreException(HighscoreError.network, cause: error);
    });
    return pending;
  }

  Future<SupabaseClient> _initialize() async {
    final supabase = await Supabase.initialize(
      url: url,
      publishableKey: publishableKey,
      authOptions: const FlutterAuthClientOptions(detectSessionInUri: false),
      postgrestOptions: PostgrestClientOptions(requestTimeout: requestTimeout),
    );
    return supabase.client;
  }

  @override
  Future<void> signIn() async {
    final client = await _ensureClient();
    if (client.auth.currentSession != null) {
      return;
    }
    try {
      await client.auth.signInAnonymously();
    } on AuthException catch (exception) {
      throw HighscoreException(
        HighscoreError.notAuthenticated,
        hint: exception.message,
        cause: exception,
      );
    } on Exception catch (exception) {
      throw HighscoreException(HighscoreError.network, cause: exception);
    }
  }

  @override
  Future<RunToken> startRun() async {
    final json = await _call((rpc) => rpc.startRun());
    return RunToken(id: json['run_id'] as String, seq: json['seq'] as int);
  }

  @override
  Future<int> reportProgress({
    required String runId,
    required RunSnapshot snapshot,
  }) async {
    final json = await _call(
      (rpc) => rpc.reportProgress(
        pRunId: runId,
        pSeq: snapshot.seq,
        pElapsedDays: snapshot.elapsedDays,
        pTotalEarned: snapshot.totalEarned,
        pBalance: snapshot.balance,
        pOwned: snapshot.owned,
      ),
    );
    return json['seq'] as int;
  }

  @override
  Future<RunState> runState({required String runId}) async {
    return RunState.fromJson(
      await _call((rpc) => rpc.runState(pRunId: runId)),
    );
  }

  @override
  Future<SubmitResult> submitScore({
    required String runId,
    required String name,
    required RunSnapshot snapshot,
  }) async {
    final json = await _call(
      (rpc) => rpc.submitScore(
        pRunId: runId,
        pName: name,
        pSeq: snapshot.seq,
        pElapsedDays: snapshot.elapsedDays,
        pTotalEarned: snapshot.totalEarned,
        pBalance: snapshot.balance,
        pOwned: snapshot.owned,
      ),
    );
    return SubmitResult.fromJson(json);
  }

  @override
  Future<int> reportBrokenCapitalism({
    required String runId,
    required RunSnapshot snapshot,
  }) async {
    final json = await _call(
      (rpc) => rpc.reportBrokenCapitalism(
        pRunId: runId,
        pSeq: snapshot.seq,
        pElapsedDays: snapshot.elapsedDays,
        pTotalEarned: snapshot.totalEarned,
        pBalance: snapshot.balance,
        pOwned: snapshot.owned,
      ),
    );
    return json['seq'] as int;
  }

  @override
  Future<Leaderboard> fetchLeaderboard({
    LeaderboardPeriod period = LeaderboardPeriod.allTime,
  }) async {
    return Leaderboard.fromJson(
      await _call((rpc) => rpc.leaderboard(pPeriod: period.code)),
    );
  }

  /// Every highscore function returns a `jsonb` envelope, which the generated
  /// methods type as `Object?`, so the envelope is unpacked here.
  Future<Map<String, dynamic>> _call(
    Future<Object?> Function(PostgrestRpc rpc) function,
  ) async {
    final client = await _ensureClient();
    final Object? result;
    try {
      result = await function(client.rpc);
    } on PostgrestApiException catch (exception) {
      if (_isAuthFailure(exception)) {
        await _forgetSession(client);
        throw HighscoreException(
          HighscoreError.notAuthenticated,
          hint: exception.message,
          cause: exception,
        );
      }
      throw HighscoreException(
        HighscoreError.fromCode(exception.message),
        hint: exception.hint,
        cause: exception,
      );
    } on AuthException catch (exception) {
      await _forgetSession(client);
      throw HighscoreException(
        HighscoreError.notAuthenticated,
        hint: exception.message,
        cause: exception,
      );
    } on Exception catch (exception) {
      throw HighscoreException(HighscoreError.network, cause: exception);
    }
    if (result is! Map<String, dynamic>) {
      throw HighscoreException(HighscoreError.unknown, hint: '$result');
    }
    if (result['ok'] != true) {
      throw HighscoreException(
        HighscoreError.fromCode(result['error'] as String?),
        hint: result['hint'] as String?,
      );
    }
    return result;
  }

  bool _isAuthFailure(PostgrestApiException exception) {
    final code = exception.errorCode ?? '';
    return exception.statusCode == 401 ||
        exception.statusCode == 403 ||
        code == '42501' ||
        code.startsWith('PGRST30');
  }

  Future<void> _forgetSession(SupabaseClient client) async {
    try {
      await client.auth.signOut();
    } on Exception {
      return;
    }
  }
}
