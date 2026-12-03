package dev.rock.shell;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.graphics.drawable.GradientDrawable;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.ParcelFileDescriptor;
import android.os.SystemClock;
import android.text.InputType;
import android.view.View;
import android.view.Gravity;
import android.view.WindowInsets;
import android.view.inputmethod.InputMethodManager;
import android.widget.ViewFlipper;
import android.widget.RadioGroup;
import android.widget.RadioButton;
import android.widget.Button;
import android.widget.CheckBox;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONArray;
import org.json.JSONObject;

/** Unprivileged RockstarOS shell. Persistent work and execution remain in the Platform Broker. */
public final class MainActivity extends Activity {
    private static final String ARTICLE_TOOL = "article-preparation@1";
    static final int LOCAL_AI_STATUS_API_VERSION = 4;
    private ShellUi ui;
    private AutoCloseable visibleBrokerBinding;
    private ViewFlipper pages;
    private final TextView[] navigation = new TextView[4];
    private final LinearLayout[] pageContent = new LinearLayout[4];
    private TextView homeWorkSummary, homeConnectionStatus, localAiStatus;
    private EditText homePrompt;
    private RadioGroup homeExecutionChoice;
    private TextView homeModelChoice, modelChoiceStatus, discoveryStatus;
    private EditText discoveryQuery;
    private LinearLayout discoveryResults;
    private Button discoverySearch;
    private String preparedModelDigest, preparedModelPrompt;
    private int modelChoiceRevision;
    private final Runnable refreshModelChoice = this::prepareModelChoice;
    private LinearLayout cloudLlmPanel, manualToolPanel;
    private TerminalVoice voice;
    private int selectedPage;
    private LinearLayout workComposer, workFilters;
    private Button newWorkButton, zemaStopButton;
    private TextView workOverview, notificationStatus;
    private Button homeNextAction, pauseWorkButton;
    private JSONArray latestWorks = new JSONArray();
    private String workFilter = "all", focusedWorkId;
    private boolean localWorkPaused;
    private static final int REQUEST_NOTIFICATIONS = 711;
    private final android.window.OnBackInvokedCallback backToHome = this::navigateBack;
    private boolean backToHomeRegistered;
    private static final int CREATE_BACKUP_DOCUMENT = 201;
    private static final int OPEN_BACKUP_DOCUMENT = 202;
    private static final int CREATE_ARTIFACT_DOCUMENT = 203;
    private static final int REQUEST_HOME_ROLE = 204;
    private static final int OPEN_MODEL_DOCUMENT = 205;
    private LinearLayout localModels;
    private TextView localModelMessage;
    private LinearLayout modelDownloadPanel;
    private String modelImportProfileId;
    private boolean modelImportBusy;
    private TextView homeRoleStatus;
    private String artifactExportWorkId;
    private boolean artifactExportRaw;
    private boolean artifactPickerReturned;
    private final Handler localTaskHandler = new Handler(Looper.getMainLooper());
    private JSONObject lastAccountPresentation = new JSONObject();
    private JSONObject lastLocalPresentation;
    private final Runnable localTaskRefresh = this::refreshLocalJobs;
    private final java.util.Map<String, String> reviewDrafts = new java.util.HashMap<>();
    private String renderedWorkState;
    private final ExecutorService worker = Executors.newSingleThreadExecutor();
    private final ExecutorService controlWorker = Executors.newSingleThreadExecutor();
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private final Handler deviceLinkHandler = new Handler(Looper.getMainLooper());
    private final Handler cloudTaskHandler = new Handler(Looper.getMainLooper());
    private ConnectivityManager cloudConnectivityManager;
    private ConnectivityManager.NetworkCallback cloudConnectivityCallback;
    private boolean cloudNetworkValidated;
    private LinearLayout form, jobs;
    private LinearLayout advancedPanel;
    private TextView message, skyStatus, recoveryStatus, recoveryPhraseView, deviceCapabilityStatus;
    private TextView accountLinkStatus, accountLinkCode;
    private TextView cloudServiceHomeStatus;
    private LinearLayout entitlementClaimPanel;
    private EditText entitlementClaimPackageInput;
    private TextView entitlementClaimStatus;
    private LinearLayout cloudTaskActions;
    private TextView cloudTaskDetailStatus;
    private LinearLayout cloudTaskDetailActions;
    private EditText cloudLlmPrompt, cloudLlmBudget, cloudLlmCurrency;
    private CheckBox cloudLlmSaveResult, cloudLlmExecutionConsent;
    private TextView cloudLlmQuoteSummary;
    private Button cloudLlmExecuteButton;
    private String cloudLlmQuotedPrompt, cloudLlmQuoteId, cloudLlmApprovalDigest, cloudLlmQuotedModel, cloudLlmQuotedCurrency;
    private long cloudLlmQuotedCapMinor;
    private int cloudLlmQuotedOutputLimit;
    private boolean cloudLlmQuotedSaveResult;
    private EditText cloudA2aPrompt, cloudA2aBudget, cloudA2aCurrency;
    private CheckBox cloudA2aQuoteDisclosureConsent;
    private TextView cloudA2aQuoteStatus;
    private LinearLayout cloudA2aAgentList;
    private LinearLayout cloudA2aParentList;
    private EditText cloudA2aParentBudget;
    private TextView cloudA2aParentSelection;
    private Button cloudA2aPrepareDraftButton, cloudA2aRecoverDraftButton;
    private Button cloudA2aWalletApprovalButton, cloudA2aWalletReserveButton, cloudA2aWalletReleaseButton;
    private Button cloudA2aBrokerProofButton;
    private Button cloudA2aFinalApprovalButton, cloudA2aExecutionRecoveryButton;
    private CheckBox cloudA2aPaidExecutionConsent, cloudA2aExecutionConsent;
    private JSONObject cloudA2aVerifiedQuote;
    private JSONObject cloudA2aCurrentDraft;
    private String cloudA2aQuotedPrompt, cloudA2aQuotedCurrency, cloudA2aQuotedAgentId;
    private long cloudA2aQuotedBudgetMinor;
    private String cloudA2aSelectedParentId, cloudA2aSelectedParentTitle;
    private String cloudA2aRecoveryParentId, cloudA2aRecoveryIdempotencyKey, cloudA2aRecoveryInputSha256;
    private String cloudA2aWalletApprovalId, cloudA2aHeldDelegationId;
    private Button accountLinkApprovalButton, accountLinkCheckButton;
    private LinearLayout recoveryChallenge;
    private EditText zemaPrompt, markdown, summary, paid, url, cutoff, price;
    private EditText recoveryPhraseInput;
    private EditText esimChallengeInput;
    private TextView esimGatewayResult;
    private EditText a2aBrokerKeyIdInput, a2aSettlementDelegationIdInput;
    private TextView a2aBrokerStatus;
    private CheckBox zemaConsent, consent, sample;
    private LocalSubmission zemaSubmission, articleSubmission;
    private Button zemaSubmitButton, articleSubmitButton, zemaRecoveryButton, articleRecoveryButton;
    private final List<EditText> recoveryConfirmationInputs = new ArrayList<>();
    private volatile String skySelectionToken;
    private volatile String deviceLinkFlowId, deviceLinkApprovalUri;
    private volatile long deviceLinkNextPollAt;
    private boolean activityResumed;
    private boolean cloudServiceHomeRequestInFlight;
    private final Runnable cloudTaskRefresh = () -> {
        if (activityResumed && !isDestroyed()) refreshCloudServiceHome();
    };
    private final Runnable deviceLinkPoll = this::pollDeviceLink;
    private volatile String recoverySetupToken, restorePhraseForPicker;
    private volatile long deviceCapabilityExpiresAt = -1;
    private Runnable deviceCapabilityExpiry;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        zemaSubmission = localSubmission("zema_submission_recovery");
        articleSubmission = localSubmission("article_submission_recovery");
        agentSubmission = localSubmission("sky_agent_submission_recovery");
        ui = new ShellUi(this);
        createShellFrame();
        heading(pageContent[1], "Sky", "やりたいことから、必要な担当へ。");
        LinearLayout toolCard = ui.card(pageContent[1]); toolCard.setTag("sky-tools-card");
        heading(pageContent[2], "仕事", "いまの状態と、次にすること");
        workOverview = label(pageContent[2], "保存した仕事を確認しています…", 15);
        newWorkButton = button(pageContent[2], "＋ 新しい依頼", () -> { selectPage(0); homePrompt.requestFocus(); }); ui.primary(newWorkButton);
        LinearLayout filters = new LinearLayout(this); workFilters = filters;
        String[] filterNames = {"すべて", "確認待ち", "進行中", "履歴"};
        String[] filterKeys = {"all", "review", "active", "history"};
        for (int i = 0; i < filterNames.length; i++) {
            final String filter = filterKeys[i];
            Button chip = ui.button(filters, filterNames[i], () -> {
                workFilter = filter; focusedWorkId = null; renderedWorkState = null; render(latestWorks); scrollPageTop(2);
            });
            chip.setTextSize(12); chip.setPadding(0, ui.dp(8), 0, ui.dp(8));
            LinearLayout.LayoutParams layout = new LinearLayout.LayoutParams(0, -2, 1);
            layout.setMargins(ui.dp(2), 0, ui.dp(2), 0); chip.setLayoutParams(layout); chip.setTag("filter-" + filter);
        }
        pageContent[2].addView(filters);
        workComposer = ui.card(pageContent[2]); workComposer.setVisibility(View.GONE);
        LinearLayout composer = workComposer;
        jobs = ui.column(); pageContent[2].addView(jobs);
        button(pageContent[2], "進捗を更新", () -> perform(connection -> null));
        pauseWorkButton = button(pageContent[2], "端末の仕事を一時停止", () -> changeLocalPause(!localWorkPaused));
        label(pageContent[2], "端末の停止とクラウドの取消は別です。保存した成果は残ります。", 12);
        heading(pageContent[3], "設定", "本人・端末・保存と復旧");
        if (getResources().getBoolean(R.bool.rockstar_service_setup_enabled)) {
            button(pageContent[3], "Sky・Eveの利用開始", () -> startActivity(new Intent(this, ServiceSetupActivity.class)));
        }
        form = ui.card(pageContent[3]);
        label(form, "仕事のお知らせ", 18);
        notificationStatus = label(form, "通知状態を確認しています…", 14);
        button(form, "仕事の通知を受け取る", this::enableWorkNotifications);
        button(form, "通知の種類・音を変更", () -> {
            Intent settings = new Intent(android.provider.Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                .putExtra(android.provider.Settings.EXTRA_APP_PACKAGE, getPackageName());
            startActivity(settings);
        });
        button(form, "仕事の通知を止める", () -> {
            WorkNotifications.disable(this); updateNotificationStatus();
        });
        label(form, "ホームと端末の設定", 18);
        homeRoleStatus = label(form, "ホームはAndroidの選択画面で変更・解除できます。", 14);
        button(form, "このアプリをホームに選ぶ", this::chooseDefaultHome);
        button(form, "Androidの設定を開く", () -> openSystemSettings(android.provider.Settings.ACTION_SETTINGS));
        button(form, "アプリを開く", this::showInstalledApps);
        label(form, "Rockstarアカウント", 18);
        label(form, "連携するとクラウドの利用権・仕事を確認できます。端末内ツールの利用には不要です。", 14);
        accountLinkStatus = label(form, "アカウント状態を確認中…", 15);
        accountLinkCode = label(form, "", 26); accountLinkCode.setTextIsSelectable(true);
        button(form, "Rockstarアカウントを連携", this::beginDeviceLink);
        accountLinkApprovalButton = button(form, "ブラウザーで承認ページを開く", this::openDeviceLinkApproval);
        accountLinkApprovalButton.setVisibility(View.GONE);
        accountLinkCheckButton = button(form, "承認状態を確認", this::pollDeviceLink);
        accountLinkCheckButton.setVisibility(View.GONE);
        form = disclosure(pageContent[2], "クラウドの仕事");
        label(form, "クラウドの仕事", 20);
        cloudServiceHomeStatus = label(form, "アカウント連携後に、利用権とクラウド作業をここで確認できます。", 14);
        button(form, "クラウドの状態・作業結果を更新", this::refreshCloudServiceHome);
        entitlementClaimPanel = new LinearLayout(this); entitlementClaimPanel.setOrientation(LinearLayout.VERTICAL);
        entitlementClaimPanel.setVisibility(View.GONE); form.addView(entitlementClaimPanel);
        label(entitlementClaimPanel, "購入済みSIM/eSIMのRockstarOS利用権を登録", 18);
        label(entitlementClaimPanel, "販売元から届いた購入claim JSONを貼り付けます。登録先はこのRockstar IDです。回線開通とは別です。", 13);
        entitlementClaimPackageInput = new EditText(this);
        entitlementClaimPackageInput.setHint("{\"claim\":{...},\"claimCode\":\"rsk_…\"}");
        entitlementClaimPackageInput.setMinLines(3);
        entitlementClaimPackageInput.setMaxLines(8);
        entitlementClaimPackageInput.setGravity(android.view.Gravity.TOP | android.view.Gravity.START);
        entitlementClaimPackageInput.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_MULTI_LINE |
            InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS | InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD);
        entitlementClaimPackageInput.setSaveEnabled(false);
        entitlementClaimPackageInput.setAutofillHints((String[]) null);
        entitlementClaimPackageInput.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
        entitlementClaimPackageInput.setTextColor(ShellUi.INK);
        entitlementClaimPackageInput.setHintTextColor(ShellUi.MUTED);
        entitlementClaimPanel.addView(entitlementClaimPackageInput, new LinearLayout.LayoutParams(-1, -2));
        button(entitlementClaimPanel, "このRockstar IDへ利用権を登録", this::confirmEntitlementClaim);
        entitlementClaimStatus = label(entitlementClaimPanel, "claimは端末に保存せず、登録後に入力欄から消去します。", 13);
        cloudTaskActions = new LinearLayout(this); cloudTaskActions.setOrientation(LinearLayout.VERTICAL);
        form.addView(cloudTaskActions);
        cloudTaskDetailStatus = label(form, "詳細を開くと、選択した仕事の状態または成果を取得します。", 13);
        cloudTaskDetailStatus.setTextIsSelectable(true);
        cloudTaskDetailActions = new LinearLayout(this); cloudTaskDetailActions.setOrientation(LinearLayout.VERTICAL);
        form.addView(cloudTaskDetailActions);
        form = disclosure(pageContent[1], "クラウドエージェントを選ぶ・見積を確認");
        label(form, "Sky エージェントを探して見積を確認", 20);
        label(form, "接続済みエージェントの自己申告情報を確認し、依頼文を見積のため提供元へ送る場合は明示同意します。ここでは見積だけを取得し、有料実行は開始しません。", 14);
        cloudA2aPrompt = field(form, "エージェントへ依頼する内容", "", true);
        cloudA2aCurrency = field(form, "見積通貨（ISO 4217）", "USD", false);
        cloudA2aBudget = field(form, "この依頼の最大額（通貨単位）", "1.00", false);
        cloudA2aQuoteDisclosureConsent = new CheckBox(this);
        cloudA2aQuoteDisclosureConsent.setText("依頼文をRockstarOSの見積サービス経由で選択したエージェントへ送信することに同意する");
        styleCheckBox(cloudA2aQuoteDisclosureConsent); form.addView(cloudA2aQuoteDisclosureConsent);
        button(form, "接続済みエージェントを表示", this::refreshCloudA2AAgents);
        cloudA2aAgentList = new LinearLayout(this); cloudA2aAgentList.setOrientation(LinearLayout.VERTICAL);
        form.addView(cloudA2aAgentList);
        cloudA2aQuoteStatus = label(form, "エージェントを選ぶと提供元署名済み見積を確認します。見積は有料実行の承認ではありません。", 14);
        cloudA2aQuoteStatus.setTextIsSelectable(true);
        label(form, "エージェントに頼む仕事", 16);
        label(form, "作業中または成果の確認待ちのZema 仕事だけを選べます。エージェントへの依頼案を保存してもエージェントへは送信されません。", 13);
        cloudA2aParentSelection = label(form, "この仕事全体未選択", 14);
        cloudA2aParentList = new LinearLayout(this); cloudA2aParentList.setOrientation(LinearLayout.VERTICAL);
        form.addView(cloudA2aParentList);
        cloudA2aParentBudget = field(form, "この仕事全体で許可する最大額（見積通貨）", "2.00", false);
        cloudA2aPrepareDraftButton = button(form, "見積条件でエージェントへの依頼案を保存", this::prepareCloudA2ADelegation);
        cloudA2aPrepareDraftButton.setVisibility(View.GONE);
        cloudA2aRecoverDraftButton = button(form, "前回のエージェントへの依頼案をIDで照合", this::recoverCloudA2ADelegation);
        cloudA2aRecoverDraftButton.setVisibility(View.GONE);
        cloudA2aPaidExecutionConsent = new CheckBox(this);
        cloudA2aPaidExecutionConsent.setText("このエージェントへの依頼案の見積上限を端末内予算管理に予約する（クラウド実行の承認とは別です）");
        styleCheckBox(cloudA2aPaidExecutionConsent); cloudA2aPaidExecutionConsent.setVisibility(View.GONE); form.addView(cloudA2aPaidExecutionConsent);
        cloudA2aWalletApprovalButton = button(form, "利用額の予約の内容を確認して本人承認へ", this::requestCloudA2AWalletApproval);
        cloudA2aWalletApprovalButton.setVisibility(View.GONE);
        cloudA2aWalletReserveButton = button(form, "本人確認後に利用額の上限を予約", this::confirmCloudA2AWalletReservation);
        cloudA2aWalletReserveButton.setVisibility(View.GONE);
        cloudA2aWalletReleaseButton = button(form, "クラウド実行前の利用額の予約を解除", this::releaseCloudA2AWalletReservation);
        cloudA2aWalletReleaseButton.setVisibility(View.GONE);
        cloudA2aExecutionConsent = new CheckBox(this);
        cloudA2aExecutionConsent.setText("この依頼をクラウド エージェントへ渡し、端末が圏外でも継続することに同意する（予約上限を超える追加実行は許可しない）");
        styleCheckBox(cloudA2aExecutionConsent); cloudA2aExecutionConsent.setVisibility(View.GONE); form.addView(cloudA2aExecutionConsent);
        cloudA2aBrokerProofButton = button(form, "同意した内容を実行管理サービス証明として登録", this::registerCloudA2ABrokerAuthorization);
        cloudA2aBrokerProofButton.setVisibility(View.GONE);
        cloudA2aFinalApprovalButton = button(form, "クラウド作業を最終承認", this::confirmCloudA2AExecution);
        cloudA2aFinalApprovalButton.setVisibility(View.GONE);
        cloudA2aExecutionRecoveryButton = button(form, "同じクラウド依頼の番号の状態を再確認", this::recoverCloudA2AExecution);
        cloudA2aExecutionRecoveryButton.setVisibility(View.GONE);
        cloudLlmPanel = disclosure(pageContent[2], "クラウドsiへの依頼・見積");
        form = cloudLlmPanel;
        label(form, "クラウドsiへの依頼", 20);
        label(form, "見積依頼では入力をRockstarOSのサービスへ送ります。si 提供元への実行送信は行いません。上限は表示通貨の金額で入力してください。", 14);
        cloudLlmPrompt = field(form, "クラウドsiに依頼する内容", "", true);
        cloudLlmCurrency = field(form, "見積通貨（ISO 4217）", "USD", false);
        cloudLlmBudget = field(form, "この依頼で許可する最大額（通貨単位）", "1.00", false);
        cloudLlmSaveResult = new CheckBox(this);
        cloudLlmSaveResult.setText("完了後に成果をクラウドへ保存し、端末から再取得できるようにする");
        styleCheckBox(cloudLlmSaveResult); form.addView(cloudLlmSaveResult);
        cloudLlmQuoteSummary = label(form, "未見積。実行前にこの依頼の上限額を確認します。", 14);
        button(form, "料金を見積もって依頼を準備", this::prepareCloudLlmQuote);
        cloudLlmExecutionConsent = new CheckBox(this);
        cloudLlmExecutionConsent.setText("表示された上限額を承認し、この依頼をクラウドへ送信する");
        styleCheckBox(cloudLlmExecutionConsent); cloudLlmExecutionConsent.setVisibility(View.GONE); form.addView(cloudLlmExecutionConsent);
        cloudLlmExecuteButton = button(form, "上限を承認してクラウド実行", this::executeCloudLlmQuote);
        cloudLlmExecuteButton.setVisibility(View.GONE);
        label(form, "このShellのツールは端末内で動作します。有料クラウド作業は見積・上限承認・利用明細の経路が接続するまで開始しません。", 15);
        form = ui.card(pageContent[3]);
        label(form, "この端末の対応状況", 18);
        deviceCapabilityStatus = label(form, "端末機能を確認中…", 14);
        button(form, "端末対応を再確認", () -> perform(connection -> null));
        localAiStatus = label(form, "端末内siの準備状態は確認待ちです。", 14);
        button(form, "端末内siの接続を確認", this::checkLocalAi);
        form = toolCard;
        label(form, "使うツール", 13);
        skyStatus = label(form, "Skyの選択を確認中…", 16);
        button(form, "出典整理 → 無料記事 　変更", () -> perform(connection -> {
            connection.selectSkyTool(ARTICLE_TOOL); return null;
        }));
        label(form, "出典整理と無料記事の準備。自動計画には対応する端末内モデルが必要です。", 14);
        button(form, "このツールで依頼を準備", () -> { selectPage(0); homePrompt.requestFocus(); });
        LinearLayout modelCard = ui.card(pageContent[1]); modelCard.setTag("sky-models-card");
        label(modelCard, "端末内モデル", 18);
        label(modelCard, "対応するGGUFを選び、ライセンス・容量・署名・ハッシュを確認して導入します。検索で見つけた対応モデルは、同意後にWi-Fiで取得できます。", 14);
        localModelMessage = label(modelCard, "未確認。導入や再読込みは本人操作で開始します。", 14);
        button(modelCard, "モデルの導入状態を確認", this::refreshLocalModels);
        localModels = new LinearLayout(this); localModels.setOrientation(LinearLayout.VERTICAL); modelCard.addView(localModels);
        LinearLayout discoveryCard = ui.card(pageContent[1]); discoveryCard.setTag("sky-discovery-card");
        pageContent[1].removeView(discoveryCard); pageContent[1].addView(discoveryCard, 2);
        label(discoveryCard, "公開siを探す", 18);
        label(discoveryCard, "検索語だけをGitHub・Hugging Faceへ送ります。依頼や原稿は送りません。GitHubは更新順、Hugging Faceはダウンロード数順でモデルやエージェントの関連候補を探します。", 14);
        discoveryQuery = field(discoveryCard, "モデル名・公開キーワード", "Qwen", false);
        discoverySearch = button(discoveryCard, "今の公開モデルを検索", this::searchPublicModels);
        discoveryStatus = label(discoveryCard, "未検索。公開情報は導入・動作・ライセンス適合の保証ではありません。", 14);
        button(discoveryCard, "Xで最新の投稿を探す（外部）", () -> {
            String q = discoveryQuery.getText().toString().trim();
            if (q.isEmpty() || q.length() > 80) { discoveryQuery.setError("1〜80文字で入力してください"); return; }
            new AlertDialog.Builder(this).setTitle("Xで検索")
                .setMessage("検索語「" + q + " open si」をXへ渡し、外部ブラウザを開きます。X APIは未接続のため、投稿をSky内で取得・検証はしません。")
                .setPositiveButton("Xを開く", (d, w) -> openPublicModelUrl("https://x.com/search?q=" + android.net.Uri.encode(q + " open LLM") + "&f=live"))
                .setNegativeButton("戻る", null).show();
        });
        modelDownloadPanel = new LinearLayout(this); modelDownloadPanel.setOrientation(LinearLayout.VERTICAL); discoveryCard.addView(modelDownloadPanel);
        button(discoveryCard, "ダウンロード状態を確認", this::refreshModelDownload); refreshModelDownload();
        buildAddonPanel(pageContent[1]);
        discoveryResults = new LinearLayout(this); discoveryResults.setOrientation(LinearLayout.VERTICAL); discoveryCard.addView(discoveryResults);
        form = composer;
        label(form, "依頼を確認", 20);
        button(form, "依頼を閉じて仕事を見る", () -> { workComposer.setVisibility(View.GONE); scrollPageTop(2); });
        label(form, "要約・翻訳・コードの下書き・計画・アイデア生成に対応します。記事は既存の2 ツールへ接続します。生成したコードは文章として保存します。", 14);
        zemaPrompt = field(form, "何をしたいですか？", "", true);
        modelChoiceStatus = label(form, "モデルは実行前に確認します。", 14);
        button(form, "使うモデルを変更", this::showModelChooser);
        button(form, "Skyでモデルを導入・接続", () -> selectPage(1));
        zemaConsent = new CheckBox(this); zemaConsent.setText("この依頼を端末内siで計画し、検査に通ったツールの実行と成果物保存を許可する"); styleCheckBox(zemaConsent); form.addView(zemaConsent);
        message = label(form, "", 16);
        zemaSubmitButton = button(form, "Jenniferに計画と実行を依頼", this::submitZema); ui.primary(zemaSubmitButton);
        zemaSubmitButton.setEnabled(false);
        zemaPrompt.addTextChangedListener(new android.text.TextWatcher() {
            public void beforeTextChanged(CharSequence value, int start, int count, int after) { }
            public void onTextChanged(CharSequence value, int start, int before, int count) { invalidateModelChoice(); }
            public void afterTextChanged(android.text.Editable value) { }
        });
        zemaStopButton = button(form, "端末の実行を一時停止", () -> changeLocalPause(true)); zemaStopButton.setVisibility(View.GONE);
        zemaRecoveryButton = button(form, "未確認の依頼を履歴で確認", () -> reviewPendingSubmission(zemaSubmission, zemaRecoveryButton));
        updateSubmissionRecovery(zemaSubmission, zemaRecoveryButton);
        button(form, "端末内siの接続を確認", this::checkLocalAi);

        advancedPanel = disclosure(pageContent[3], "バックアップと復元");
        label(advancedPanel, "バックアップと復元", 22);
        label(advancedPanel, "通常は触る必要ありません。復元用の情報は端末外へ送信しません。", 16);
        recoveryStatus = label(advancedPanel, "復元設定を確認中…", 16);
        recoveryPhraseView = label(advancedPanel, "", 16); recoveryPhraseView.setTextIsSelectable(true);
        recoveryChallenge = new LinearLayout(this); recoveryChallenge.setOrientation(LinearLayout.VERTICAL);
        advancedPanel.addView(recoveryChallenge);
        button(advancedPanel, "復元用24単語を新しく準備", this::beginRecoverySetup);
        button(advancedPanel, "指定された単語を確認して有効化", this::confirmRecoverySetup);
        button(advancedPanel, "暗号化バックアップを書き出す", this::chooseBackupDestination);
        recoveryPhraseInput = field(advancedPanel, "復元時だけ24単語を入力", "", true);
        button(advancedPanel, "バックアップから復元", this::chooseBackupSource);
        advancedPanel = disclosure(pageContent[3], "開発者向けの接続・端末鍵");
        label(advancedPanel, "Sky エージェント連携と予算管理受取", 22);
        label(advancedPanel, "端末鍵登録は認証済みRockstarアカウントと端末の機器で保護する本人確認情報を使います。強い保護が利用できない端末は登録できません。クラウド成果の予算管理反映は、同じエージェント依頼の端末内承認・予約が存在する場合だけ行い、未承認の依頼を実行しません。", 15);
        a2aBrokerStatus = label(advancedPanel, "エージェント用端末鍵は未確認です。", 14);
        button(advancedPanel, "この端末の本人確認情報を登録", this::enrollA2ABrokerDevice);
        a2aBrokerKeyIdInput = field(advancedPanel, "失効する登録鍵のkey ID", "", false);
        button(advancedPanel, "サーバーで鍵を失効し、この端末鍵を削除", this::confirmRevokeA2ABrokerDevice);
        a2aSettlementDelegationIdInput = field(advancedPanel, "承認済みエージェント依頼のdelegation ID", "", false);
        button(advancedPanel, "既存の予算管理受取を同期", this::syncA2AWalletSettlement);
        label(advancedPanel, "eSIM端末認証（開発用）", 22);
        label(advancedPanel, "サインイン済みの注文画面で発行したchallenge JSONを貼り付けると、実行管理サービスがchallenge nonceに結び付いたAndroid Keystore鍵を準備します。証明書チェーンはサーバーへ戻すための公開情報です。これはeSIMの導入・利用権を確認せず、回線を有効化しません。", 15);
        esimChallengeInput = field(advancedPanel, "challenge JSON", "", true);
        esimGatewayResult = label(advancedPanel, "", 13); esimGatewayResult.setTextIsSelectable(true);
        button(advancedPanel, "端末認証鍵を準備", this::provisionEsimGatewayKey);
        manualToolPanel = disclosure(pageContent[2], "siなしで記事を整える");
        advancedPanel = manualToolPanel;
        label(advancedPanel, "原稿を確認して端末内ツールで処理", 18);
        label(advancedPanel, "siは使いません。入力した原稿・要約・条件を、出典整理と無料記事の2工程で処理して保存します。", 14);
        markdown = field(advancedPanel, "原稿（Markdown）", "", true);
        summary = field(advancedPanel, "まとめ（- で始まる3〜5項目）", "", true);
        cutoff = field(advancedPanel, "無料範囲の文字数", "40", false);
        price = field(advancedPanel, "完全版の表示価格（円・課金はしません）", "500", false);
        paid = field(advancedPanel, "完全版に残る内容", "", false);
        url = field(advancedPanel, "完全版の記事URL（https://note.com/.../n/...）", "", false);
        consent = new CheckBox(this); consent.setText("この原稿と成果物を端末に保存し、2工程を自動で実行することを許可する"); styleCheckBox(consent); advancedPanel.addView(consent);
        sample = new CheckBox(this); sample.setText("サンプル検証（最初の工程の結果を確認し、次へ進めない）"); styleCheckBox(sample); advancedPanel.addView(sample);
        articleSubmitButton = button(advancedPanel, "仕事を保存して自動実行を予約", this::submitArticle);
        articleRecoveryButton = button(advancedPanel, "未確認の手動依頼を履歴で確認", () -> reviewPendingSubmission(articleSubmission, articleRecoveryButton));
        updateSubmissionRecovery(articleSubmission, articleRecoveryButton);
        button(advancedPanel, "全停止（保存した仕事は残す）", () -> changeLocalPause(true));
        button(advancedPanel, "自動実行を再開", () -> changeLocalPause(false));
        button(advancedPanel, "進捗を更新", () -> perform(connection -> null));
        organizeSkyPage();
        buildHomePage();
        Object retained = getLastNonConfigurationInstance();
        if (retained instanceof String[]) {
            String[] drafts = (String[]) retained;
            homePrompt.setText(drafts[0]); zemaPrompt.setText(drafts[1]);
        }
        focusedWorkId = state == null ? null : state.getString("focusedWorkId");
        selectPage(state == null ? 0 : state.getInt("selectedPage", 0));
        openNotificationIntent(getIntent());
        updateNotificationStatus();
        refreshLocalModels();
    }

    private void createShellFrame() {
        getWindow().setStatusBarColor(ShellUi.SURFACE);
        getWindow().setNavigationBarColor(ShellUi.SURFACE);
        getWindow().setSoftInputMode(android.view.WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE);
        LinearLayout root = ui.column(); root.setBackgroundColor(ShellUi.BACKGROUND);
        root.setFocusableInTouchMode(true);
        root.setOnApplyWindowInsetsListener((view, insets) -> {
            android.graphics.Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
            android.graphics.Insets keyboard = insets.getInsets(WindowInsets.Type.ime());
            view.setPadding(bars.left, bars.top, bars.right, Math.max(bars.bottom, keyboard.bottom));
            return WindowInsets.CONSUMED;
        });
        LinearLayout header = new LinearLayout(this); header.setGravity(Gravity.CENTER_VERTICAL);
        header.setPadding(ui.dp(22), ui.dp(12), ui.dp(22), ui.dp(12));
        android.widget.ImageView companyMark = new android.widget.ImageView(this);
        companyMark.setImageResource(R.drawable.company_mark);
        companyMark.setContentDescription("avokado 会社ロゴ");
        companyMark.setScaleType(android.widget.ImageView.ScaleType.FIT_CENTER);
        header.addView(companyMark, new LinearLayout.LayoutParams(ui.dp(30), ui.dp(30)));
        TextView brand = new TextView(this); brand.setText("RockstarOS"); brand.setTextSize(18);
        brand.setTextColor(ShellUi.INK); brand.setTypeface(android.graphics.Typeface.create("sans-serif-medium", android.graphics.Typeface.NORMAL));
        header.addView(brand, new LinearLayout.LayoutParams(0, -2, 1f));
        TextView preview = new TextView(this); preview.setText("Developer Preview"); preview.setTextSize(10);
        preview.setTextColor(ShellUi.MUTED); preview.setPadding(ui.dp(8), ui.dp(5), ui.dp(8), ui.dp(5));
        preview.setBackground(ui.surface(ShellUi.SURFACE, ShellUi.LINE, 7)); header.addView(preview);
        root.addView(header);
        View topLine = new View(this); topLine.setBackgroundColor(ShellUi.LINE);
        root.addView(topLine, new LinearLayout.LayoutParams(-1, ui.dp(1)));
        pages = new ViewFlipper(this); pages.setTag("pages");
        for (int index = 0; index < pageContent.length; index++) {
            ScrollView scroll = new ScrollView(this); scroll.setFillViewport(true);
            scroll.setClipToPadding(false); scroll.setVerticalScrollBarEnabled(false);
            pageContent[index] = ui.column(); pageContent[index].setTag("page-" + index);
            pageContent[index].setPadding(ui.dp(20), ui.dp(12), ui.dp(20), ui.dp(28));
            scroll.addView(pageContent[index]); pages.addView(scroll);
        }
        root.addView(pages, new LinearLayout.LayoutParams(-1, 0, 1f));
        View line = new View(this); line.setBackgroundColor(ShellUi.LINE);
        root.addView(line, new LinearLayout.LayoutParams(-1, ui.dp(1)));
        LinearLayout bar = new LinearLayout(this); bar.setBackgroundColor(ShellUi.SURFACE);
        bar.setPadding(ui.dp(8), ui.dp(6), ui.dp(8), ui.dp(6));
        String[] names = {"ホーム", "Sky", "仕事", "設定"};
        for (int index = 0; index < names.length; index++) {
            final int destination = index;
            navigation[index] = ui.navigation(bar, names[index], index, () -> selectPage(destination));
        }
        root.addView(bar); setContentView(root); root.requestFocus(); root.requestApplyInsets();
        root.post(() -> {
            android.view.WindowInsetsController controller = getWindow().getInsetsController();
            if (controller != null) controller.setSystemBarsAppearance(
                android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                    | android.view.WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS,
                android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                    | android.view.WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS);
        });
    }

    private void buildHomePage() {
        LinearLayout home = pageContent[0];
        heading(home, "Jennifer", "つくりたいことを、ここから。");
        LinearLayout categories = new LinearLayout(this);
        categories.setOrientation(LinearLayout.HORIZONTAL);
        categories.setPadding(0, ui.dp(8), 0, ui.dp(12));
        home.addView(categories, new LinearLayout.LayoutParams(-1, -2));
        homeCategory(categories, "探す", () -> selectPage(1));
        homeCategory(categories, "つくる", () -> homePrompt.requestFocus());
        homeCategory(categories, "仕事と成果", () -> selectPage(2));
        LinearLayout compose = ui.card(home);
        label(compose, "やりたいこと", 21);
        homePrompt = field(compose, "例：部屋の片づけを始める記事をつくる", "", true);
        homePrompt.setTag("home-prompt"); homePrompt.setMinLines(3);
        label(compose, "実行する場所", 13);
        homeExecutionChoice = new RadioGroup(this);
        String[] choices = {"自動 · 作業に合う導入済みモデル", "このPixelのツールで整える · モデル不要", "このPixelのsiに依頼する · モデルを指定", "クラウドに依頼する · まず見積"};
        for (int index = 0; index < choices.length; index++) {
            RadioButton option = new RadioButton(this);
            option.setId(3100 + index); option.setText(choices[index]); option.setTextColor(ShellUi.INK); option.setTextSize(14);
            option.setButtonTintList(new android.content.res.ColorStateList(
                new int[][]{new int[]{android.R.attr.state_checked}, new int[]{}}, new int[]{ShellUi.ACCENT, ShellUi.MUTED}));
            option.setMinHeight(ui.dp(48)); homeExecutionChoice.addView(option);
        }
        android.content.SharedPreferences choicesStore = getSharedPreferences("terminal_preferences", MODE_PRIVATE);
        int selected = choicesStore.getBoolean("modelChoiceDefaultV1", false) ? choicesStore.getInt("executionChoice", 3100) : 3100;
        choicesStore.edit().putBoolean("modelChoiceDefaultV1", true).apply();
        homeExecutionChoice.check(selected >= 3100 && selected <= 3103 ? selected : 3100);
        homeExecutionChoice.setOnCheckedChangeListener((group, id) -> {
            choicesStore.edit().putInt("executionChoice", id).apply(); updateModelChoiceLabel(); invalidateModelChoice();
        });
        compose.addView(homeExecutionChoice);
        homeModelChoice = label(compose, "", 13); updateModelChoiceLabel();
        button(compose, "siを自分で選ぶ", this::showModelChooser);
        ui.primary(button(compose, "依頼の内容を確認", this::prepareHomeRequest));
        button(compose,"いつも任せる担当を作る",()->{selectPage(1);showOwnedAgentCreator();});
        label(compose, "確認した後に開始します。入力だけでは実行しません。", 12);
        LinearLayout resume = ui.card(home);
        homeWorkSummary = label(resume, "保存された仕事を確認中…", 16);
        homeNextAction = button(resume, "仕事を見る", () -> selectPage(2)); ui.primary(homeNextAction);
        LinearLayout voicePanel = disclosure(home, "音声で入力・読み上げ");
        TextView voiceStatus = label(voicePanel, "対応する端末内の音声サービスを使います。", 13);
        voiceStatus.setTag("voice-status"); voice = new TerminalVoice(this, homePrompt, voiceStatus);
        button(voicePanel, "話して入力", voice::start);
        button(voicePanel, "音声を止める", voice::stop);
        button(voicePanel, "依頼を読み上げる", () -> voice.speak(homePrompt.getText().toString()));
        LinearLayout connections = disclosure(home, "能力と接続の状態");
        homeConnectionStatus = label(connections, "準備状態を確認中…", 13);
        button(connections, "Skyで能力を選ぶ", () -> selectPage(1));
        button(connections, "接続・端末の設定", () -> selectPage(3));
        button(home, "アプリ・電話・カメラを開く", this::showInstalledApps);
        zemaPrompt.setTag("work-prompt"); zemaConsent.setTag("work-consent");
        articleSubmitButton.setTag("manual-submit"); consent.setTag("manual-consent");
    }

    private void homeCategory(LinearLayout parent, String name, Runnable action) {
        TextView category = new TextView(this);
        category.setText(name);
        category.setTextSize(13);
        category.setTextColor(ShellUi.INK);
        category.setGravity(Gravity.CENTER);
        category.setMinHeight(ui.dp(48));
        category.setClickable(true);
        category.setFocusable(true);
        category.setBackground(ui.surface(ShellUi.SURFACE, ShellUi.LINE, 24));
        category.setOnClickListener(view -> action.run());
        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(0, -2, 1f);
        params.setMargins(ui.dp(3), 0, ui.dp(3), 0);
        parent.addView(category, params);
    }

    private String selectedModelChoice() {
        int route = homeExecutionChoice == null ? 3100 : homeExecutionChoice.getCheckedRadioButtonId();
        return route == 3100 ? "auto"
            : getSharedPreferences("terminal_preferences", MODE_PRIVATE).getString("preferredLocalModel", "auto");
    }

    private void updateModelChoiceLabel() {
        if (homeModelChoice == null) return;
        String choice = selectedModelChoice();
        homeModelChoice.setText("auto".equals(choice) ? "標準は自動。使うモデルと理由を、開始前に表示します。"
            : "指定中: " + ("dev.rock.qwen25-15b-q4km".equals(choice) ? "Qwen2.5 1.5B" : "dev.rock.qwen25-coder-15b-q4km".equals(choice) ? "Qwen2.5 Coder 1.5B" : "dev.rock.qwen3-4b-2507-q4km".equals(choice) ? "Qwen3 4B Instruct" : "dev.rock.qwen3-06b-q8".equals(choice) ? "Qwen3 0.6B（診断用）" : "選択したモデル") + " · 別モデルへ自動で変更しません。");
    }

    private void showModelChooser() {
        worker.execute(() -> {
            try {
                JSONArray models = new JSONObject(new ShellConnection(this).localModelCatalog()).getJSONArray("models");
                java.util.List<String> names = new ArrayList<>(), ids = new ArrayList<>();
                names.add("自動 — 作業に合う導入済みモデル"); ids.add("auto");
                for (int i = 0; i < models.length(); i++) {
                    JSONObject model = models.getJSONObject(i);
                    names.add(model.getString("name") + ("dev.rock.qwen25-15b-q4km".equals(model.optString("profileId")) ? " · 発想は内容品質不合格" : "") + ("dev.rock.qwen3-06b-q8".equals(model.optString("profileId")) ? " · 品質不合格/診断用" : "") + (model.optBoolean("cached") && model.optBoolean("licenseAccepted") ? " · 導入済み" : " · Skyで準備が必要"));
                    ids.add(model.getString("profileId"));
                }
                runOnUiThread(() -> {
                    if (isDestroyed()) return;
                    new AlertDialog.Builder(this).setTitle("使うsiを選ぶ")
                        .setItems(names.toArray(new String[0]), (dialog, index) -> {
                            String choice = ids.get(index);
                            getSharedPreferences("terminal_preferences", MODE_PRIVATE).edit().putString("preferredLocalModel", choice).apply();
                            homeExecutionChoice.check("auto".equals(choice) ? 3100 : 3102);
                            updateModelChoiceLabel(); invalidateModelChoice();
                        }).setNegativeButton("戻る", null).show();
                });
            } catch (Exception unavailable) { runOnUiThread(() -> { if (!isDestroyed()) homeModelChoice.setText("モデル一覧を読めません。Skyで状態を確認してください。"); }); }
        });
    }

    private void openPublicModelUrl(String value) {
        android.net.Uri uri = android.net.Uri.parse(value);
        if (!"https".equals(uri.getScheme()) || uri.getUserInfo() != null || uri.getPort() != -1
            || !java.util.Set.of("github.com", "huggingface.co", "x.com").contains(uri.getHost())) return;
        try { startActivity(new Intent(Intent.ACTION_VIEW, uri).addCategory(Intent.CATEGORY_BROWSABLE)); }
        catch (android.content.ActivityNotFoundException missing) { discoveryStatus.setText("ブラウザが見つかりません。端末の設定を確認してください。"); }
    }

    private void preparePublicModelInstall(String id) {
        worker.execute(() -> {
            try {
                JSONObject prepared = new JSONObject(new ShellConnection(this).preparePublicModelInstall(id));
                if (!"prepared".equals(prepared.optString("status"))) throw new IllegalStateException();
                runOnUiThread(() -> {
                    if (isDestroyed()) return;
                    LinearLayout content = new LinearLayout(this); content.setOrientation(LinearLayout.VERTICAL); content.setPadding(32, 16, 32, 16);
                    label(content, prepared.optString("name") + "\n" + prepared.optString("licenseId")
                        + "\n容量: " + android.text.format.Formatter.formatFileSize(this,prepared.optLong("bytes")) + "\n" + prepared.optString("source")
                        + "\nSHA-256: " + prepared.optString("sha256")
                        + (prepared.optBoolean("reusableCache") ? "\n保存済みの同一重みを再検証できます。" : "\nWi-Fi接続時に取得します。"), 13);
                    button(content, "ライセンスを見る", () -> openPublicModelUrl(prepared.optString("licenseUrl")));
                    CheckBox consent = new CheckBox(this); consent.setText("ライセンスと容量を確認し、このモデルの取得と導入準備に同意する"); styleCheckBox(consent); content.addView(consent);
                    AlertDialog dialog = new AlertDialog.Builder(this).setTitle("モデルを取得") .setView(content)
                        .setPositiveButton("取得を始める", null).setNegativeButton("戻る", null).create();
                    dialog.setOnShowListener(d -> {
                        dialog.getButton(AlertDialog.BUTTON_POSITIVE).setEnabled(false);
                        consent.setOnCheckedChangeListener((b, checked) -> dialog.getButton(AlertDialog.BUTTON_POSITIVE).setEnabled(checked));
                        dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v -> {
                            if (!consent.isChecked()) return; dialog.dismiss();
                            modelDownloadAction(c -> c.beginPublicModelDownload(id, true));
                        });
                    }); dialog.show();
                });
            } catch (Exception failure) { runOnUiThread(() -> { if (!isDestroyed()) discoveryStatus.setText("導入条件を確認できません。対応モデルと実行管理サービスの版を確認してください。"); }); }
        });
    }
    private interface ModelDownloadCall { String run(ShellConnection connection) throws Exception; }
    private void modelDownloadAction(ModelDownloadCall call) {
        if (modelDownloadPanel != null) { modelDownloadPanel.removeAllViews(); label(modelDownloadPanel, "モデルの状態を確認しています…", 14); }
        worker.execute(() -> {
            try {
                JSONObject result = new JSONObject(call.run(new ShellConnection(this)));
                runOnUiThread(() -> { if (!isDestroyed()) {
                    renderModelDownload(result);
                    if ("installed".equals(result.optString("status"))) { refreshLocalModels(); checkLocalAi(); invalidateModelChoice(); }
                } });
            } catch (Exception failure) { runOnUiThread(() -> { if (!isDestroyed()) { modelDownloadPanel.removeAllViews(); label(modelDownloadPanel, "状態を取得できません。再確認できます。", 14); } }); }
        });
    }
    private void refreshModelDownload() { modelDownloadAction(ShellConnection::publicModelInstallStatus); }
    private void renderModelDownload(JSONObject result) {
        modelDownloadPanel.removeAllViews(); String state = result.optString("status");
        if ("idle".equals(state)) return;
        String name = result.optString("name", "モデル");
        String label = "downloaded".equals(state) ? "取得済み。出典・ハッシュ・実行アプリの検証と導入が必要です。"
            : "installed".equals(state) ? "導入完了。作業に合わせて選択できます。"
            : "downloading".equals(state) ? "Wi-Fiで取得中 " + result.optLong("bytesDownloaded") + " / " + result.optLong("bytesTotal") + " bytes"
            : "paused".equals(state) ? ("waiting_to_retry".equals(result.optString("pauseReason")) ? "通信が途切れたため、Androidの再接続を待っています。取得済みの位置から再開します。" : "取得は待機中です。Wi-Fi・保存容量を確認してください。")
            : "profile_changed".equals(state) ? "モデルの導入条件が更新されています。以前の取得があれば中止し、現行の条件を確認してください。"
            : "cancelled".equals(state) ? "取得を中止しました。" : "MODEL_PROFILE_SWITCH_HAS_PINNED_WORK".equals(result.optString("code")) ? "以前のモデルを使う仕事が残っています。その仕事を完了または中止してから、取得状況を更新してもう一度導入してください。" : SkyLanguage.issue(result.optString("code"));
        label(modelDownloadPanel, name + "\n" + label, 14);
        String operation = result.optString("operationId");
        if ("failed".equals(state)) button(modelDownloadPanel, "取得状況を更新", this::refreshModelDownload);
        if ("downloaded".equals(state)) button(modelDownloadPanel, "検証してPixelへ導入", () -> modelDownloadAction(c -> c.finishPublicModelInstall(operation, true)));
        if (java.util.Set.of("downloaded", "downloading", "paused").contains(state) || "profile_changed".equals(state) && !result.optBoolean("terminal"))
            button(modelDownloadPanel, "この取得を中止", () -> modelDownloadAction(c -> c.cancelPublicModelDownload(operation)));
    }

    private AlertDialog skyAgentDialog;
    private EditText addonSource;
    private TextView addonStatus;
    private LinearLayout addonList;
    private LocalSubmission agentSubmission;
    private Button agentRecovery;
    private void buildAddonPanel(LinearLayout parent) {
        LinearLayout panel=ui.card(parent);panel.setTag("sky-agents-card");parent.removeView(panel);parent.addView(panel,Math.min(3,parent.getChildCount()));label(panel,"si社員・エージェント",19);
        ui.primary(button(panel,"自分用の担当を作る",this::showOwnedAgentCreator));
        label(panel,"名前と役割を決めて保存し、実際の依頼を渡せます。作成しただけでは作業を始めません。",13);
        label(panel,"Hugging Faceの公開モデルURL、またはGitHubのエージェント定義JSONのURLから追加できます。作者署名の有無・互換性・版・容量・権限を確認します。",13);
        addonSource=field(panel,"公開元のURL","https://huggingface.co/作者/モデル",false);
        button(panel,"追加する内容を確認",()->inspectAddon(addonSource.getText().toString().trim()));
        addonStatus=label(panel,"追加後、モデルは導入して手動・自動選択、エージェントはここから依頼できます。",13);
        button(panel,"追加したものを確認",this::refreshAddons);
        agentRecovery=button(panel,"未確認のエージェント依頼を履歴で確認",()->reviewPendingSubmission(agentSubmission,agentRecovery));
        addonList=new LinearLayout(this);addonList.setOrientation(LinearLayout.VERTICAL);panel.addView(addonList);refreshAddons();
    }
    private void showOwnedAgentCreator() {
        LinearLayout body=ui.column();body.setPadding(ui.dp(16),ui.dp(12),ui.dp(16),ui.dp(12));
        label(body,"名前と、いつも任せたい役割を決めます。この端末の自分用として保存します。",15);
        EditText name=field(body,"担当の名前","",false);name.setTag("owned-agent-name");
        EditText instructions=field(body,"いつも任せたい役割・守ってほしいこと","",true);instructions.setTag("owned-agent-instructions");instructions.setMinLines(3);
        label(body,"得意にしてほしい仕事",14);RadioGroup choices=new RadioGroup(this);choices.setTag("owned-agent-tasks");
        String[] tasks={"planning","writing","summary","translation","code"},names={"段取りや確認","説明文や下書き","メモの整理","翻訳","コードの下書き"};
        for(int i=0;i<tasks.length;i++){RadioButton choice=new RadioButton(this);choice.setId(View.generateViewId());choice.setTag("owned-task-"+tasks[i]);choice.setText(names[i]);choice.setTextColor(ShellUi.INK);choices.addView(choice);}choices.check(choices.getChildAt(0).getId());body.addView(choices);
        TextView status=label(body,"端末内の文章作成から始めます。作った役割は後から何度でも使えます。",13);status.setTag("owned-agent-creation-status");
        ScrollView scroll=new ScrollView(this);scroll.addView(body);
        AlertDialog dialog=new AlertDialog.Builder(this).setTitle("自分用の担当を作る").setView(scroll).setPositiveButton("内容を確認",null).setNegativeButton("戻る",null).create();
        dialog.setOnShowListener(v->dialog.getButton(-1).setOnClickListener(clicked->{
            String person=name.getText().toString().trim(),role=instructions.getText().toString().trim();
            if(person.isEmpty()||person.length()>80){name.setError("名前を1〜80文字で入力してください");return;}
            if(role.isEmpty()||role.getBytes(java.nio.charset.StandardCharsets.UTF_8).length>1100){instructions.setError("役割を入力してください。長い場合は、まず大事なことに絞ってください");return;}
            Button check=dialog.getButton(-1);check.setEnabled(false);status.setText("保存する内容を確認しています…");
            String task=((String)choices.findViewById(choices.getCheckedRadioButtonId()).getTag()).substring("owned-task-".length());
            worker.execute(()->{try{
                JSONObject proposal=new JSONObject(new ShellConnection(this).prepareOwnedSkyAgent(person,role,task));
                runOnUiThread(()->{if(isDestroyed())return;check.setEnabled(true);
                    if("prepared".equals(proposal.optString("status"))){dialog.dismiss();confirmAddon(proposal);}
                    else status.setText(SkyLanguage.issue(proposal.optString("code")));});
            }catch(Exception unavailable){runOnUiThread(()->{if(!isDestroyed()){check.setEnabled(true);status.setText("内容を確認できません。入力は残っています。接続を確認して、もう一度確認してください。");}});}});
        }));skyAgentDialog=dialog;dialog.show();
    }
    private void prepareOwnedAgain(JSONObject definition) {
        worker.execute(()->{try{JSONObject recipe=definition.getJSONObject("recipe"),proposal=new JSONObject(new ShellConnection(this).prepareOwnedSkyAgent(definition.getString("name"),definition.getString("instructions"),recipe.getString("task")));
            runOnUiThread(()->{if(isDestroyed())return;if("prepared".equals(proposal.optString("status")))confirmAddon(proposal);else addonStatus.setText(SkyLanguage.issue(proposal.optString("code")));});
        }catch(Exception unavailable){runOnUiThread(()->{if(!isDestroyed())addonStatus.setText("役割を読み直せません。追加一覧を更新してください。");});}});
    }
    private static boolean ownedAgent(JSONObject definition) {
        return "owner_created_private_definition_not_reviewed".equals(definition.optString("authorProof"));
    }
    private static String agentOrigin(String source) {
        return source.startsWith("rockstaros://owner/")?"この端末で自分が作成":source;
    }
    private void inspectAddon(String source) {
        addonStatus.setText("公開元と固定版、対応形式を確認しています…");
        worker.execute(()->{
            try{JSONObject p=new JSONObject(new ShellConnection(this).inspectSkyAddon(source));
                runOnUiThread(()->{
                    if(isDestroyed())return;
                    if("choose_file".equals(p.optString("status"))){
                        JSONArray files=p.optJSONArray("files");if(files==null||files.length()==0){addonStatus.setText("この版に対応する単一GGUFファイルがありません。");return;}
                        String[] names=new String[files.length()];for(int i=0;i<names.length;i++){JSONObject f=files.optJSONObject(i);names[i]=f.optString("name")+" · "+android.text.format.Formatter.formatFileSize(this,f.optLong("bytes"));}
                        new AlertDialog.Builder(this).setTitle("導入するGGUFを選ぶ").setItems(names,(d,i)->inspectAddon(files.optJSONObject(i).optString("source"))).setNegativeButton("戻る",null).show();
                    }else if("prepared".equals(p.optString("status")))confirmAddon(p);
                    else addonStatus.setText(SkyLanguage.issue(p.optString("code"))+"\nこの形式に対応する接続機能を確認してください。");
                });
            }catch(Exception failure){runOnUiThread(()->{if(!isDestroyed())addonStatus.setText("公開元を確認できません。URLと通信を確認して再試行してください。");});}
        });
    }
    private void confirmAddon(JSONObject p) {
        JSONObject d=p.optJSONObject("definition");if(d==null)return;
        boolean owned=ownedAgent(d);boolean model="model".equals(d.optString("kind"));JSONObject entry=d.optJSONObject("entry"),profile=entry==null?null:entry.optJSONObject("profile");
        String details=d.optString("name")+"\n"+d.optString("source")+"\n定義SHA-256: "+p.optString("digest")
            +"\n作者署名なし。公開リポジトリの版を利用者が選ぶ追加です。品質は未検証です。";
        if(model&&profile!=null)details+="\n"+profile.optString("licenseId")+" · "+android.text.format.Formatter.formatFileSize(this,profile.optLong("artifactBytes"))
            +"\n重みSHA-256: "+profile.optString("weightsSha256")+"\nまず手動で試せます。試験した作業を確認してから、自動選択への参加を別に設定できます。";
        else details+="\n"+d.optJSONObject("recipe").optString("licenseId")+" · "+("local-tools/1".equals(d.optJSONObject("recipe").optString("runner"))?"端末内ツール: "+d.optJSONObject("recipe").optJSONArray("tools")+" · 文書の下書きを作成・価格/URLは仮設定":"端末内テキスト生成のみ")+"・追加権限なし・通信なし\n指示: "+d.optString("instructions");
        if(owned)details=d.optString("name")+"\n\n役割: "+d.optString("instructions")+"\n\n自分専用・この端末内に保存。公開・販売・外部送信は行いません。実行する依頼と使うモデルは、この後に別に確認します。";
        LinearLayout view=new LinearLayout(this);view.setOrientation(LinearLayout.VERTICAL);view.setPadding(28,16,28,16);label(view,details,13);
        CheckBox agreed=new CheckBox(this);agreed.setTag("agent-admission-consent");agreed.setText(owned?"名前と役割を確認し、自分用の担当として保存する":"配布元・版・ライセンス・未検証の範囲を確認し、この定義を追加する");styleCheckBox(agreed);view.addView(agreed);
        ScrollView scroll=new ScrollView(this);scroll.addView(view);
        AlertDialog dialog=new AlertDialog.Builder(this).setTitle(owned?"担当の内容を確認":model?"モデル定義を追加":"エージェントを追加").setView(scroll).setPositiveButton(owned?"作成する":"追加する",null).setNegativeButton("戻る",null).create();
        dialog.setOnShowListener(v->{dialog.getButton(-1).setEnabled(false);agreed.setOnCheckedChangeListener((b,c)->dialog.getButton(-1).setEnabled(c));
            dialog.getButton(-1).setOnClickListener(b->{if(!agreed.isChecked())return;dialog.dismiss();worker.execute(()->{
                try{JSONObject result=new JSONObject(new ShellConnection(this).addSkyAddon(p.optString("proposalId"),p.optString("digest"),true));
                    runOnUiThread(()->{if(isDestroyed())return;addonStatus.setText("added".equals(result.optString("status"))?(owned?"担当を作成しました。一覧の「この担当に依頼」から仕事を渡せます。":"追加しました。モデルの導入、またはエージェントへの依頼へ進めます。"):SkyLanguage.issue(result.optString("code")));refreshAddons();refreshLocalModels();});
                }catch(Exception failure){runOnUiThread(()->addonStatus.setText("追加結果を確認できません。「追加したものを確認」で照合してください。"));}
            });});});skyAgentDialog=dialog;dialog.show();
    }
    private void refreshAddons(){
        if(addonList==null)return;worker.execute(()->{
            try{JSONArray rows=new JSONObject(new ShellConnection(this).skyAddons()).getJSONArray("addons");
                runOnUiThread(()->{if(isDestroyed())return;addonList.removeAllViews();updateSubmissionRecovery(agentSubmission,agentRecovery);
                    for(int i=0;i<rows.length();i++){JSONObject row=rows.optJSONObject(i),d=row.optJSONObject("definition");if(d==null)continue;
                        LinearLayout card=ui.card(addonList);label(card,d.optString("name"),16);label(card,(row.optBoolean("revoked")?"無効":"利用できます")+" · "+(ownedAgent(d)?"自分用の担当":"model".equals(d.optString("kind"))?"モデル":"エージェント")+"\n"+agentOrigin(d.optString("source")),12);
                        if(ownedAgent(d))label(card,"役割: "+d.optString("instructions"),13);
                        if(row.optBoolean("revoked")){
                            if("agent".equals(d.optString("kind")))button(card,"内容を再確認して有効にする",()->{if(ownedAgent(d))prepareOwnedAgain(d);else inspectAddon(d.optString("source"));});
                            else label(card,"このモデル版は無効です。必要なら別の版を追加してください。",12);
                            continue;
                        }String digest=row.optString("digest");
                        if("model".equals(d.optString("kind"))){
                            button(card,"このモデルをPixelへ導入",()->preparePublicModelInstall(d.optString("id")));
                            button(card,"自動選択で使う作業を設定",()->configureAddonAutomatic(row));
                        }
                        else button(card,ownedAgent(d)?"この担当に依頼":"このエージェントに依頼",()->openAddonAgent(digest,d.optString("name")));
                        button(card,"この追加を無効にする",()->new AlertDialog.Builder(this).setTitle("追加を無効にする")
                            .setMessage("保存した仕事と成果は残ります。モデルのこの版は再導入できなくなり、未完了の仕事は以後の推論が停止します。エージェント設定は新規依頼を停止し、内容の再確認後に有効化できます。")
                            .setPositiveButton("無効にする",(x,y)->worker.execute(()->{try{JSONObject result=new JSONObject(new ShellConnection(this).revokeSkyAddon(digest,true));runOnUiThread(()->{addonStatus.setText("revoked".equals(result.optString("status"))?"無効にしました。保存した仕事と成果は残ります。":SkyLanguage.issue(result.optString("code")));refreshAddons();refreshLocalModels();});}catch(Exception failure){runOnUiThread(()->addonStatus.setText("無効化の結果を確認できません。再読込みしてください。"));}})).setNegativeButton("戻る",null).show());
                    }
                });
            }catch(Exception failure){runOnUiThread(()->{if(!isDestroyed())addonStatus.setText("追加一覧を取得できません。");});}
        });
    }
    private void configureAddonAutomatic(JSONObject row){
        JSONArray trials=row.optJSONArray("schemaTrialTasks"),configured=row.optJSONArray("automaticTasks");
        if(trials==null||trials.length()==0){addonStatus.setText("先にこのモデルを手動選択して実際に使い、保存した生成結果を確認してください。形式試験に成功した作業を候補にできます。");return;}
        String[] names=new String[trials.length()];boolean[] checked=new boolean[names.length];
        for(int i=0;i<names.length;i++){String task=trials.optString(i);names[i]=task.equals("code")?"コード下書き":task.equals("summary")?"要約":task.equals("translation")?"翻訳":task.equals("planning")?"計画・発想":"文章作成";
            if(configured!=null)for(int j=0;j<configured.length();j++)checked[i]|=task.equals(configured.optString(j));}
        new AlertDialog.Builder(this).setTitle("自動選択で使う作業")
            .setMultiChoiceItems(names,checked,(dialog,which,value)->checked[which]=value)
            .setPositiveButton("生成結果を確認して候補にする",(dialog,which)->{
                JSONArray tasks=new JSONArray();for(int i=0;i<checked.length;i++)if(checked[i])tasks.put(trials.optString(i));
                worker.execute(()->{try{JSONObject result=new JSONObject(new ShellConnection(this).configureSkyModelAutomaticTasks(row.optString("digest"),row.optLong("automaticRevision",0),tasks.toString(),true));
                    runOnUiThread(()->{if(isDestroyed())return;addonStatus.setText("configured".equals(result.optString("status"))?"自動選択の候補を更新しました。形式試験は一般的な内容品質の保証ではありません。":SkyLanguage.issue(result.optString("code")));refreshAddons();invalidateModelChoice();});
                }catch(Exception failure){runOnUiThread(()->addonStatus.setText("設定結果を確認できません。再読込みしてください。"));}});
            }).setNegativeButton("戻る",null).show();
    }
    private void openAddonAgent(String digest,String name){
        LinearLayout content=new LinearLayout(this);content.setOrientation(LinearLayout.VERTICAL);content.setPadding(28,16,28,16);
        EditText request=field(content,"今回、任せたい依頼","",true);request.setTag("agent-real-request");
        button(content,"使うsiを変更（標準は自動）",this::showModelChooser);
        label(content,"対応モデルと宣言されたツールを確認して、成果物を端末内に保存します。役割と依頼が長い場合は、大事なことに絞ってください。",13);
        ScrollView scroll=new ScrollView(this);scroll.addView(content);
        skyAgentDialog=new AlertDialog.Builder(this).setTitle(name).setView(scroll).setPositiveButton("モデルと実行条件を確認",(d,w)->prepareAddonAgent(digest,request.getText().toString()))
            .setNegativeButton("戻る",null).create();skyAgentDialog.show();
    }
    private void prepareAddonAgent(String digest,String request){
        String choice=getSharedPreferences("terminal_preferences",MODE_PRIVATE).getString("preferredLocalModel","auto");
        worker.execute(()->{try{JSONObject p=new JSONObject(new ShellConnection(this).prepareSkyAgent(digest,choice,request));
            runOnUiThread(()->{if(isDestroyed())return;if(!"prepared".equals(p.optString("status"))){addonStatus.setText(SkyLanguage.issue(p.optString("code")));return;}
                LinearLayout view=new LinearLayout(this);view.setOrientation(LinearLayout.VERTICAL);view.setPadding(28,16,28,16);
                JSONArray operations=p.optJSONArray("tools");boolean usesTools=operations!=null&&operations.length()>0;
                label(view,request+"\nモデル: "+p.optString("name")+"\n"+p.optString("reason")+"\n"+p.optString("warning")
                    +(usesTools?"\n実行するツール（順番）: "+toolNames(operations)+"\n端末内の文書加工と成果保存。価格・URLは下書きの仮設定です。公開・販売・外部送信は行いません。":""),14);
                CheckBox consent=new CheckBox(this);consent.setTag("agent-run-consent");consent.setText(usesTools?"このエージェント設定と依頼を、このPixelのモデルと表示したツールで処理して成果を保存する":"このエージェント設定と依頼を、このPixelのモデルで処理して成果を保存する");styleCheckBox(consent);view.addView(consent);
                ScrollView runScroll=new ScrollView(this);runScroll.addView(view);
                AlertDialog dialog=new AlertDialog.Builder(this).setTitle("エージェントへの依頼を確認").setView(runScroll).setPositiveButton("開始する",null).setNegativeButton("戻る",null).create();
                dialog.setOnShowListener(x->{Button start=dialog.getButton(-1);start.setEnabled(false);consent.setOnCheckedChangeListener((v,c)->start.setEnabled(c));
                    start.setOnClickListener(v->{if(!consent.isChecked())return;submitAddonAgent(digest,request,p.optString("manifestDigest"),start,dialog);});});skyAgentDialog=dialog;dialog.show();
            });
        }catch(Exception failure){runOnUiThread(()->addonStatus.setText("モデルの準備を確認できません。"));}});
    }
    private void submitAddonAgent(String digest,String request,String modelDigest,Button start,AlertDialog dialog){
        LocalSubmission.Attempt attempt=beginSubmission(agentSubmission,start,LocalSubmission.fingerprint("sky-agent",digest,request,modelDigest));if(attempt==null)return;
        worker.execute(()->{try{JSONObject result=new JSONObject(new ShellConnection(this).submitSkyAgent(digest,attempt.requestId,request,modelDigest,true));
            String work=result.optString("workId");boolean queued="queued".equals(result.optString("status"))&&validLocalWorkId(work);
            runOnUiThread(()->{if(isDestroyed())return;finishSubmission(agentSubmission,attempt,queued,start,agentRecovery);
                if(queued){dialog.dismiss();openWork(work);perform(c->null);}else addonStatus.setText(SkyLanguage.issue(result.optString("code"))+" 未確認の依頼は履歴から、同じ入力で確認してください。");});
        }catch(Exception failure){runOnUiThread(()->{finishSubmission(agentSubmission,attempt,false,start,agentRecovery);addonStatus.setText("結果が未確認です。同じ依頼を再試行すると同じIDで照合します。");});}});
    }

    private void searchPublicModels() {
        String query = discoveryQuery.getText().toString().trim();
        if (query.isEmpty() || query.length() > 80 || query.codePoints().anyMatch(Character::isISOControl)) {
            discoveryQuery.setError("公開キーワードを1〜80文字で入力してください"); return;
        }
        discoverySearch.setEnabled(false); discoveryResults.removeAllViews();
        discoveryStatus.setText("公開情報を検索しています。モデルは導入・実行しません。");
        worker.execute(() -> {
            try {
                JSONObject result = new JSONObject(new ShellConnection(this).searchPublicModels(query));
                runOnUiThread(() -> {
                    if (isDestroyed()) return;
                    discoverySearch.setEnabled(true);
                    StringBuilder status = new StringBuilder("検索語: ").append(query).append(" · ");
                    String state = result.optString("status");
                    status.append("ok".equals(state) ? "両方の取得に成功" : "partial".equals(state) ? "一部だけ取得" : "rate_limited".equals(state) ? "少し待って再検索してください" : "取得できませんでした。通信を確認して再検索できます");
                    if (result.optLong("fetchedAt") > 0) status.append("\n照会: ").append(java.time.Instant.ofEpochMilli(result.optLong("fetchedAt")).toString());
                    JSONArray sources = result.optJSONArray("sources");
                    if (sources != null) for (int i = 0; i < sources.length(); i++) {
                        JSONObject source = sources.optJSONObject(i); if (source == null) continue;
                        status.append("\n").append(source.optString("source")).append(": ").append("ok".equals(source.optString("status")) ? "取得済み" : "rate_limited".equals(source.optString("status")) ? "接続先の利用制限中" : "取得失敗");
                        if (source.optBoolean("incompleteResults")) status.append("（検索結果は一部）");
                    }
                    status.append("\n対応確認済みの候補には導入ボタンを表示します。その他も追加用の条件を確認できます。"); discoveryStatus.setText(status.toString());
                    JSONArray candidates = result.optJSONArray("candidates");
                    if (candidates != null) for (int i = 0; i < candidates.length(); i++) {
                        JSONObject candidate = candidates.optJSONObject(i); if (candidate == null) continue;
                        LinearLayout card = ui.card(discoveryResults);
                        label(card, candidate.optString("id"), 16);
                        label(card, candidate.optString("source") + " · 更新: " + candidate.optString("updatedAt")
                            + "\nライセンスの公開表記: " + candidate.optString("licenseClaim", "unknown")
                            + "\n未導入・未検証 · Pixelへの適合は未確認", 13);
                        String url = candidate.optString("url"); button(card, "公開元で詳細を見る（外部）", () -> openPublicModelUrl(url));
                        String installId = candidate.optString("installProfileId");
                        if (!installId.isEmpty()) button(card, "条件を確認してPixelへ導入", () -> preparePublicModelInstall(installId));
                        if("huggingface".equals(candidate.optString("source")))button(card,"別のGGUFも選んで追加",()->inspectAddon(url));
                        else button(card,"エージェント定義を確認",()->inspectAddon(url+"/blob/HEAD/sky-addon.json"));
                    }
                });
            } catch (Exception unavailable) { runOnUiThread(() -> { if (!isDestroyed()) { discoverySearch.setEnabled(true); discoveryStatus.setText("検索できませんでした。通信と実行管理サービスの接続を確認してください。"); } }); }
        });
    }

    private void invalidateModelChoice() {
        modelChoiceRevision++; preparedModelDigest = null; preparedModelPrompt = null;
        if (zemaConsent != null) zemaConsent.setChecked(false);
        if (zemaSubmitButton != null) zemaSubmitButton.setEnabled(false);
        if (modelChoiceStatus != null) modelChoiceStatus.setText("依頼に合うモデルを確認します。まだ実行していません。");
        mainHandler.removeCallbacks(refreshModelChoice);
        if (zemaPrompt != null && !zemaPrompt.getText().toString().trim().isEmpty()) mainHandler.postDelayed(refreshModelChoice, 250);
    }

    private void prepareModelChoice() {
        if (isDestroyed()) return;
        final String prompt = zemaPrompt.getText().toString(), choice = selectedModelChoice();
        final int revision = modelChoiceRevision;
        worker.execute(() -> {
            try {
                JSONObject result = new JSONObject(new ShellConnection(this).prepareLocalModelChoice(choice, prompt));
                runOnUiThread(() -> {
                    if (isDestroyed() || revision != modelChoiceRevision || !prompt.equals(zemaPrompt.getText().toString())) return;
                    if ("prepared".equals(result.optString("status"))) {
                        preparedModelDigest = result.optString("manifestDigest"); preparedModelPrompt = prompt;
                        modelChoiceStatus.setText("使うモデル: " + result.optString("name") + "\n" + result.optString("reason")
                            + (result.optInt("ideaTarget") > 0 ? "\nアイデア " + result.optInt("ideaTarget") + " 件を分割生成・保存。重複・不足の回だけ最大3回生成し直します" : "") + "\n端末内で実行 · クラウド利用料なし" + (result.optString("warning").isEmpty() ? "" : "\n" + result.optString("warning")));
                        zemaConsent.setChecked(false); zemaSubmitButton.setEnabled(!zemaSubmission.inFlight());
                    } else {
                        String code = result.optString("code");
                        modelChoiceStatus.setText("TASK_REQUIRES_OTHER_CAPABILITY".equals(code)
                            ? "この作業に必要な能力をSkyで選んでください。対応する実行先を確認してから進められます。実行はしていません。"
                            : "モデルの導入・利用条件・端末の空き容量を確認してください。Skyで準備してから再入力できます。");
                    }
                });
            } catch (Exception unavailable) { runOnUiThread(() -> { if (!isDestroyed() && revision == modelChoiceRevision) modelChoiceStatus.setText("モデルの選択結果を確認できません。自動で実行・送信はしません。"); }); }
        });
    }

    private void prepareHomeRequest() {
        String draft = homePrompt.getText().toString().trim();
        if (draft.isEmpty()) { homePrompt.setError("依頼・原稿を入力してください"); return; }
        int requestedRoute = homeExecutionChoice.getCheckedRadioButtonId();
        int route = requestedRoute == 3100 ? 3102 : requestedRoute;
        EditText destination = route == 3101 ? markdown : route == 3102 ? zemaPrompt : cloudLlmPrompt;
        Runnable transfer = () -> {
            destination.setText(draft);
            if (route == 3102) invalidateModelChoice();
            // Preparing a draft never carries an earlier execution or disclosure approval.
            zemaConsent.setChecked(false); consent.setChecked(false); cloudLlmExecutionConsent.setChecked(false);
            focusedWorkId = null;
            workComposer.setVisibility(route == 3102 ? View.VISIBLE : View.GONE);
            selectPage(2);
            if (route == 3101) reveal(manualToolPanel);
            else if (route == 3103) reveal(cloudLlmPanel);
            destination.requestFocus();
            destination.post(() -> destination.requestRectangleOnScreen(
                new android.graphics.Rect(0, 0, destination.getWidth(), destination.getHeight()), true));
            message.setText(route == 3101 ? "siは使いません。原稿・条件・保存への同意を確認してください。"
                : route == 3102 ? "Skyで選んだツールと端末内モデルを確認してください。まだ実行していません。"
                : "見積の後に上限・送信先を確認します。まだクラウドへ送信していません。");
        };
        String current = destination.getText().toString().trim();
        if (!current.isEmpty() && !current.equals(draft)) {
            new AlertDialog.Builder(this).setTitle("入力中の下書きを置き換えますか？")
                .setMessage("仕事画面に別の内容が入力されています。保存済みの仕事は変更しません。")
                .setNegativeButton("戻る", null).setPositiveButton("置き換える", (dialog, which) -> transfer.run()).show();
        } else transfer.run();
    }

    private void reveal(LinearLayout contents) {
        contents.setVisibility(View.VISIBLE);
        Object control = contents.getTag();
        if (control instanceof Button) ((Button) control).setStateDescription("展開中");
    }

    private void showInstalledApps() {
        Intent launcher = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER);
        List<android.content.pm.ResolveInfo> apps = new ArrayList<>(getPackageManager().queryIntentActivities(launcher, 0));
        apps.removeIf(info -> info.activityInfo == null || getPackageName().equals(info.activityInfo.packageName));
        apps.sort(new android.content.pm.ResolveInfo.DisplayNameComparator(getPackageManager()));
        String[] labels = new String[apps.size()];
        for (int index = 0; index < apps.size(); index++) labels[index] = apps.get(index).loadLabel(getPackageManager()).toString();
        new AlertDialog.Builder(this).setTitle("アプリを開く").setItems(labels, (dialog, index) -> {
            android.content.pm.ActivityInfo app = apps.get(index).activityInfo;
            try { startActivity(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
                .setComponent(new android.content.ComponentName(app.packageName, app.name)));
            } catch (android.content.ActivityNotFoundException | SecurityException unavailable) {
                message.setText("このアプリを開けません。Androidの設定から確認してください。");
            }
        }).setNegativeButton("閉じる", null).show();
    }

    private void refreshLocalJobs() {
        if (!activityResumed || isDestroyed()) return;
        worker.execute(() -> {
            try {
                JSONObject snapshot = new JSONObject(new ShellConnection(this).snapshot());
                runOnUiThread(() -> {
                    if (!activityResumed || isDestroyed()) return;
                    localWorkPaused = snapshot.optBoolean("paused");
                    render(snapshot.optJSONArray("works") == null ? new JSONArray() : snapshot.optJSONArray("works"));
                    updateHome(snapshot, lastAccountPresentation);
                    scheduleLocalRefresh(snapshot);
                });
            } catch (Exception unavailable) {
                runOnUiThread(() -> { if (activityResumed && !isDestroyed())
                    homeWorkSummary.setText("最新の仕事状態を確認できません。進捗を更新してください。"); });
            }
        });
    }

    private void scheduleLocalRefresh(JSONObject snapshot) {
        localTaskHandler.removeCallbacks(localTaskRefresh);
        if (!activityResumed || snapshot.optBoolean("paused")) return;
        JSONArray works = snapshot.optJSONArray("works");
        if (works != null) for (int index = 0; index < works.length(); index++) {
            JSONObject work = works.optJSONObject(index);
            if (work != null && "active".equals(work.optString("state"))) {
                localTaskHandler.postDelayed(localTaskRefresh, 5_000); return;
            }
        }
    }

    private void updateHome(JSONObject snapshot, JSONObject account) {
        lastLocalPresentation = snapshot;
        localWorkPaused = snapshot.optBoolean("paused");
        pauseWorkButton.setText(localWorkPaused ? "端末の自動実行を再開" : "端末の仕事を一時停止");
        JSONArray works = snapshot.optJSONArray("works");
        int active = 0, review = 0, complete = 0;
        if (works != null) for (int i = 0; i < works.length(); i++) {
            JSONObject work = works.optJSONObject(i); if (work == null) continue;
            String state = work.optString("state");
            if ("active".equals(state)) active++;
            else if ("review".equals(state)) review++;
            else if ("completed".equals(state)) complete++;
        }
        homeWorkSummary.setText((snapshot.optBoolean("paused") ? "端末の実行を全停止中\n" : "")
            + "最近の仕事：進行中 " + active + " ・確認待ち " + review + " ・完了 " + complete
            + (snapshot.optBoolean("truncated") ? "\n最新25件を表示しています。" : ""));
        workOverview.setText((localWorkPaused ? "一時停止中 · " : "") + "確認待ち " + review + "　進行中 " + active + "　完了 " + complete);
        navigation[2].setText(review > 0 ? "仕事 · " + review : "仕事");
        String nextReview = null;
        if (works != null) for (int i = 0; i < works.length(); i++) {
            JSONObject work = works.optJSONObject(i);
            if (work != null && "review".equals(work.optString("state"))) { nextReview = work.optString("id"); break; }
        }
        final String reviewId = nextReview;
        homeNextAction.setText(review > 0 ? "確認が必要な仕事を見る" : active > 0 ? "進み具合を見る" : "保存した仕事を見る");
        homeNextAction.setOnClickListener(view -> { if (reviewId != null) openWork(reviewId); else selectPage(2); });
        JSONObject capabilities = snapshot.optJSONObject("deviceCapabilities");
        JSONObject profile = capabilities == null ? null : capabilities.optJSONObject("deviceProfile");
        JSONObject inference = profile == null ? null : profile.optJSONObject("localInferenceObservation");
        String local = validLocalInferenceObservation(inference) ? localInferenceSummary(inference) : "未確認";
        localAiStatus.setText("端末内si：" + local);
        homeConnectionStatus.setText("端末内si：" + local
            + "\nクラウド：" + ("linked".equals(account.optString("state")) ? "本人連携済み。利用権・見積を別途確認。" : "本人連携が必要")
            + "\nモデル未準備でも、入力を確認して端末内ツールを使えます。");
    }

    private void showUnlinkedCloudHome() {
        try { applyCloudServiceHome(new JSONObject().put("state", "not_linked")); }
        catch (org.json.JSONException invalid) { throw new IllegalStateException(invalid); }
    }

    private void chooseDefaultHome() {
        android.app.role.RoleManager roles = getSystemService(android.app.role.RoleManager.class);
        if (roles != null && roles.isRoleAvailable(android.app.role.RoleManager.ROLE_HOME)) {
            if (roles.isRoleHeld(android.app.role.RoleManager.ROLE_HOME)) {
                openSystemSettings(android.provider.Settings.ACTION_HOME_SETTINGS); return;
            }
            try { startActivityForResult(roles.createRequestRoleIntent(android.app.role.RoleManager.ROLE_HOME), REQUEST_HOME_ROLE); }
            catch (android.content.ActivityNotFoundException unavailable) { openSystemSettings(android.provider.Settings.ACTION_HOME_SETTINGS); }
        } else openSystemSettings(android.provider.Settings.ACTION_HOME_SETTINGS);
    }

    private void openSystemSettings(String action) {
        try { startActivity(new Intent(action)); }
        catch (android.content.ActivityNotFoundException unavailable) {
            new AlertDialog.Builder(this).setMessage("この端末では設定画面を開けません。Androidの設定から確認してください。")
                .setPositiveButton("閉じる", null).show();
        }
    }

    @Override protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent); setIntent(intent);
        if (Intent.ACTION_MAIN.equals(intent.getAction()) && intent.hasCategory(Intent.CATEGORY_HOME)) { focusedWorkId = null; selectPage(0); }
        else openNotificationIntent(intent);
    }

    private void heading(LinearLayout parent, String title, String subtitle) {
        label(parent, title, 26); label(parent, subtitle, 14);
    }

    private void organizeSkyPage() {
        LinearLayout page = pageContent[1];
        java.util.List<View> content = new java.util.ArrayList<>();
        for (int i = 2; i < page.getChildCount(); i++) {
            content.add(page.getChildAt(i));
        }
        while (page.getChildCount() > 2) page.removeViewAt(2);
        LinearLayout entry = ui.column(); page.addView(entry);
        Button requestEntry = button(entry, "仕事を依頼する", () -> { selectPage(0); homePrompt.requestFocus(); });
        ui.primary(requestEntry);
        LinearLayout tools = disclosure(page, "自分の担当と道具");
        LinearLayout models = disclosure(page, "モデル・接続");
        for (View view : content) {
            view.setBackground(null); view.setPadding(0, ui.dp(6), 0, ui.dp(8));
            Object tag = view.getTag();
            LinearLayout destination = "sky-models-card".equals(tag) || "sky-discovery-card".equals(tag) ? models : tools;
            destination.addView(view, new LinearLayout.LayoutParams(-1, -2));
        }
    }

    private LinearLayout disclosure(LinearLayout parent, String title) {
        LinearLayout card = ui.card(parent);
        LinearLayout contents = ui.column(); contents.setVisibility(View.GONE);
        Button toggle = button(card, title + "  ＋", () -> {});
        ui.quiet(toggle); card.setPadding(ui.dp(16), 0, ui.dp(16), ui.dp(8));
        toggle.setLayoutParams(new LinearLayout.LayoutParams(-1, ui.dp(52)));
        toggle.setOnClickListener(view -> {
            boolean expanded = contents.getVisibility() != View.VISIBLE;
            contents.setVisibility(expanded ? View.VISIBLE : View.GONE);
            toggle.setText(title + (expanded ? "  −" : "  ＋"));
            toggle.setStateDescription(expanded ? "展開中" : "折りたたみ");
        });
        toggle.setStateDescription("折りたたみ"); card.addView(contents);
        contents.setTag(toggle);
        return contents;
    }

    private void selectPage(int index) {
        if (voice != null) voice.stop();
        selectedPage = Math.max(0, Math.min(index, pageContent.length - 1));
        View focused = getCurrentFocus();
        if (focused != null) {
            InputMethodManager keyboard = getSystemService(InputMethodManager.class);
            if (keyboard != null) keyboard.hideSoftInputFromWindow(focused.getWindowToken(), 0);
            focused.clearFocus();
        }
        pages.setDisplayedChild(selectedPage);
        for (int tab = 0; tab < navigation.length; tab++) ui.selectNavigation(navigation[tab], tab, tab == selectedPage);
        if (selectedPage != 0 && !backToHomeRegistered) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, backToHome);
            backToHomeRegistered = true;
        } else if (selectedPage == 0 && backToHomeRegistered) {
            getOnBackInvokedDispatcher().unregisterOnBackInvokedCallback(backToHome);
            backToHomeRegistered = false;
        }
    }

    // Drafts survive configuration changes in memory only; consent is always reset.
    @Override public Object onRetainNonConfigurationInstance() {
        return new String[]{homePrompt.getText().toString(), zemaPrompt.getText().toString()};
    }

    @Override protected void onSaveInstanceState(Bundle state) {
        state.putInt("selectedPage", selectedPage);
        state.putString("focusedWorkId", focusedWorkId);
        super.onSaveInstanceState(state);
    }

    @Override public void onBackPressed() {
        if (selectedPage != 0) navigateBack(); else super.onBackPressed();
    }

    private void provisionEsimGatewayKey() {
        String challenge = esimChallengeInput.getText().toString();
        if (challenge.isEmpty() || challenge.length() > 20_000) {
            esimGatewayResult.setText("challenge JSONを確認してください。");
            return;
        }
        esimGatewayResult.setText("Android Keystoreの端末鍵を確認中…");
        worker.execute(() -> {
            String response;
            try { response = new ShellConnection(this).provisionEsimGatewayKey(challenge, false); }
            catch (Exception unavailable) { response = "{\"state\":\"blocked\",\"error\":\"BROKER_OR_KEYSTORE_UNAVAILABLE\"}"; }
            final String result = response;
            runOnUiThread(() -> { if (!isDestroyed()) esimGatewayResult.setText(result); });
        });
    }

    private void enrollA2ABrokerDevice() {
        a2aBrokerStatus.setText("RockstarアカウントとAndroid Keystoreのattestationを確認中…");
        worker.execute(() -> {
            try {
                JSONObject result = new JSONObject(new ShellConnection(this).enrollA2ABrokerDevice(false));
                String state = result.optString("state");
                if (!"registered".equals(state) && !"already_registered".equals(state))
                    throw new IllegalStateException(result.optString("error", "BROKER_ENROLLMENT_FAILED"));
                String keyId = result.optString("keyId");
                runOnUiThread(() -> {
                    if (isDestroyed()) return;
                    a2aBrokerKeyIdInput.setText(keyId);
                    a2aBrokerStatus.setText("サーバー登録済み — " + result.optString("algorithm") +
                        " / hardware-backed: " + result.optBoolean("hardwareBacked") +
                        " / StrongBox: " + result.optBoolean("strongBoxBacked") +
                        "。端末の紛失・交換時は鍵を失効してください。");
                });
            } catch (Exception failure) {
                runOnUiThread(() -> { if (!isDestroyed()) a2aBrokerStatus.setText(
                    "登録できません。サインイン、端末のロック状態、ネットワーク、対応Keystoreを確認してください。既存鍵やクラウド作業は変更していません。"); });
            }
        });
    }

    private void confirmRevokeA2ABrokerDevice() {
        String keyId = a2aBrokerKeyIdInput.getText().toString().trim();
        if (!keyId.matches("[a-f0-9]{64}")) {
            a2aBrokerStatus.setText("登録時に表示された64桁のkey IDを確認してください。"); return;
        }
        new android.app.AlertDialog.Builder(this)
            .setTitle("実行管理サービス端末鍵を失効しますか？")
            .setMessage("サーバー側で鍵を失効した後、この端末の対応する署名鍵を削除します。クラウド作業や回線は停止しません。")
            .setNegativeButton("戻る", null)
            .setPositiveButton("失効する", (dialog, which) -> revokeA2ABrokerDevice(keyId))
            .show();
    }

    private void revokeA2ABrokerDevice(String keyId) {
        a2aBrokerStatus.setText("サーバーの鍵を失効中…");
        worker.execute(() -> {
            try {
                JSONObject result = new JSONObject(new ShellConnection(this).revokeA2ABrokerDevice(keyId));
                if ("server_revoked_local_cleanup_pending".equals(result.optString("state"))) {
                    runOnUiThread(() -> { if (!isDestroyed()) a2aBrokerStatus.setText(
                        "サーバーでは失効済みですが、端末の鍵削除を確認できませんでした。key IDを残しています。再試行するか端末管理者に確認してください。"); });
                    return;
                }
                if (!"revoked".equals(result.optString("state")))
                    throw new IllegalStateException(result.optString("error", "BROKER_REVOCATION_FAILED"));
                runOnUiThread(() -> {
                    if (isDestroyed()) return;
                    a2aBrokerKeyIdInput.setText("");
                    a2aBrokerStatus.setText("サーバーで失効を確認し、端末鍵を削除しました。新しい連携には再登録が必要です。");
                });
            } catch (Exception failure) {
                runOnUiThread(() -> { if (!isDestroyed()) a2aBrokerStatus.setText(
                    "失効を確認できません。サーバー応答を照合できるまで、端末鍵は削除していません。"); });
            }
        });
    }

    private void syncA2AWalletSettlement() {
        String delegationId = a2aSettlementDelegationIdInput.getText().toString().trim();
        if (!delegationId.matches("(?i)[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}")) {
            a2aBrokerStatus.setText("正しいdelegation IDを入力してください。新しい仕事の実行は始まりません。"); return;
        }
        a2aBrokerStatus.setText("既存の端末内予算予約とクラウド署名確認記録を照合中…");
        worker.execute(() -> {
            try {
                JSONObject result = new JSONObject(new ShellConnection(this)
                    .syncA2AWalletSettlement(delegationId));
                if (!"settled".equals(result.optString("state")))
                    throw new IllegalStateException(result.optString("error", "WALLET_HANDOFF_FAILED"));
                runOnUiThread(() -> { if (!isDestroyed()) a2aBrokerStatus.setText(
                    "端末内予算管理へ照合済みの受取を反映しました。確認記録 ID: " + result.optString("receiptId")); });
            } catch (Exception failure) {
                runOnUiThread(() -> { if (!isDestroyed()) a2aBrokerStatus.setText(
                    "受取を反映できません。本人・端末鍵・既存の有効な端末内予約とクラウド 確認記録を確認してください。重複実行はせず、元の仕事は維持しています。"); });
            }
        });
    }

    @Override protected void onStart() {
        super.onStart();
        try { visibleBrokerBinding=new ShellConnection(this).bindWhileVisible(); }
        catch(Exception unavailable) { visibleBrokerBinding=null; /* Ordinary authenticated RPC still reports availability. */ }
    }
    @Override protected void onStop() {
        if(visibleBrokerBinding!=null) {
            try { visibleBrokerBinding.close(); } catch(Exception disconnected) { /* Already unbound/dead. */ }
            visibleBrokerBinding=null;
        }
        super.onStop();
    }

    @Override protected void onResume() {
        super.onResume();
        updateNotificationStatus();
        activityResumed = true;
        restoreA2ARecovery();
        observeCloudReconnect();
        boolean reportRefreshStatus = !artifactPickerReturned;
        artifactPickerReturned = false;
        perform(connection -> null, reportRefreshStatus);
    }

    @Override protected void onPause() {
        if (voice != null) voice.stop();
        activityResumed = false;
        mainHandler.removeCallbacks(refreshModelChoice);
        localTaskHandler.removeCallbacks(localTaskRefresh);
        stopObservingCloudReconnect();
        deviceLinkHandler.removeCallbacks(deviceLinkPoll);
        cloudTaskHandler.removeCallbacks(cloudTaskRefresh);
        super.onPause();
    }

    /** Refresh owner-scoped job state once after an offline-to-validated-network transition. */
    private void observeCloudReconnect() {
        if (cloudConnectivityCallback != null) return;
        cloudConnectivityManager = getSystemService(ConnectivityManager.class);
        if (cloudConnectivityManager == null) return;
        cloudNetworkValidated = false;
        cloudConnectivityCallback = new ConnectivityManager.NetworkCallback() {
            @Override public void onCapabilitiesChanged(Network network, NetworkCapabilities capabilities) {
                boolean validated = capabilities.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET) &&
                    capabilities.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED);
                if (!validated || cloudNetworkValidated) return;
                cloudNetworkValidated = true;
                mainHandler.post(() -> {
                    if (activityResumed && !isDestroyed()) refreshCloudServiceHome();
                });
            }

            @Override public void onLost(Network network) {
                cloudNetworkValidated = false;
            }
        };
        try {
            cloudConnectivityManager.registerDefaultNetworkCallback(cloudConnectivityCallback);
        } catch (RuntimeException unavailable) {
            cloudConnectivityCallback = null;
            cloudConnectivityManager = null;
        }
    }

    private void stopObservingCloudReconnect() {
        if (cloudConnectivityManager != null && cloudConnectivityCallback != null) {
            try { cloudConnectivityManager.unregisterNetworkCallback(cloudConnectivityCallback); }
            catch (RuntimeException alreadyUnregistered) { /* lifecycle cleanup is best effort */ }
        }
        cloudConnectivityCallback = null;
        cloudConnectivityManager = null;
        cloudNetworkValidated = false;
    }

    private EditText field(String title, String initial, boolean multi) { return field(form, title, initial, multi); }
    private EditText field(LinearLayout container, String title, String initial, boolean multi) {
        label(container, title, 16); EditText input = new EditText(this); input.setText(initial); input.setTextSize(16);
        input.setTextColor(ShellUi.INK); input.setHintTextColor(ShellUi.MUTED);
        input.setBackground(background(ShellUi.SURFACE, ShellUi.LINE, 24));
        input.setPadding(16, 14, 16, 14);
        input.setInputType(InputType.TYPE_CLASS_TEXT | (multi ? InputType.TYPE_TEXT_FLAG_MULTI_LINE : 0));
        input.setSingleLine(!multi); if (multi) input.setMinLines(3); ui.input(input); input.setSaveEnabled(false); container.addView(input); return input;
    }
    private TextView label(LinearLayout container, String text, int size) { return ui.text(container, text, size); }
    private Button button(LinearLayout container, String text, Runnable action) { return ui.button(container, text, action); }
    private void styleCheckBox(CheckBox box) {
        box.setTextColor(ShellUi.INK); box.setPadding(0, ui.dp(10), 0, ui.dp(10));
        box.setButtonTintList(new android.content.res.ColorStateList(
            new int[][]{new int[]{android.R.attr.state_checked}, new int[]{}}, new int[]{ShellUi.ACCENT, ShellUi.MUTED}));
    }
    private GradientDrawable background(int fill, int stroke, int radius) {
        GradientDrawable drawable = new GradientDrawable(); drawable.setColor(fill); drawable.setCornerRadius(radius * getResources().getDisplayMetrics().density);
        drawable.setStroke((int)(1 * getResources().getDisplayMetrics().density), stroke); return drawable;
    }

    private void changeLocalPause(boolean paused) {
        controlWorker.execute(() -> {
            try {
                new ShellConnection(this).setPaused(paused);
                runOnUiThread(() -> {
                    if (!isDestroyed()) {
                        message.setText(paused ? "端末の実行を停止しました。計画中の依頼も実行へ進めません。" : "自動実行を再開しました。停止済みの計画は自動再開しません。");
                        perform(connection -> null);
                    }
                });
            } catch (Exception failure) {
                runOnUiThread(() -> { if (!isDestroyed()) message.setText("停止・再開の結果を確認できません。状態を再確認してください。"); });
            }
        });
    }

    private void perform(Action action) {
        perform(action, true);
    }

    private void perform(Action action, boolean reportStatus) {
        worker.execute(() -> {
            try {
                ShellConnection connection = new ShellConnection(this);
                action.run(connection);
                JSONObject snapshot = new JSONObject(connection.snapshot());
                WorkNotifications.sync(this, snapshot, null, false);
                JSONObject deviceCapabilities = snapshot.optJSONObject("deviceCapabilities");
                JSONObject selection = new JSONObject(connection.skySelection());
                JSONObject recovery = new JSONObject(connection.recoveryStatus());
                JSONObject account = new JSONObject(connection.rockstarDeviceLinkStatus());

                boolean paused = snapshot.getBoolean("paused");
                JSONArray workItems = snapshot.getJSONArray("works");
                runOnUiThread(() -> {
                    if (!isDestroyed()) {
                        applyDeviceCapabilities(deviceCapabilities);
                        applySkySelection(selection);
                        applyRecoveryStatus(recovery);
                        applyDeviceLinkStatus(account);
                        if ("linked".equals(account.optString("state"))) refreshCloudServiceHome();
                        else showUnlinkedCloudHome();
                        if (reportStatus) message.setText(paused ? "全停止中" : "予約済みの仕事は充電中に実行します。原稿・成果物は実行管理サービス側だけに保存します。");
                        localWorkPaused = paused;
                        render(workItems);
                        lastAccountPresentation = account;
                        updateHome(snapshot, account);
                        scheduleLocalRefresh(snapshot);
                    }
                });
            } catch (Exception error) {
                runOnUiThread(() -> { if (!isDestroyed() && reportStatus) message.setText("処理できませんでした。実行管理サービス、署名、保存同意、入力内容、工程状態を確認してください。"); });
            }
        });
    }

    private void refreshCloudServiceHome() {
        if (cloudServiceHomeRequestInFlight) return;
        cloudServiceHomeRequestInFlight = true;
        cloudServiceHomeStatus.setText("クラウドの状態を取得中…");
        worker.execute(() -> {
            try {
                JSONObject response = new JSONObject(new ShellConnection(this).cloudServiceHome());
                runOnUiThread(() -> {
                    cloudServiceHomeRequestInFlight = false;
                    if (!isDestroyed()) applyCloudServiceHome(response);
                });
            } catch (Exception failure) {
                runOnUiThread(() -> {
                    cloudServiceHomeRequestInFlight = false;
                    if (!isDestroyed()) {
                        cloudTaskHandler.removeCallbacks(cloudTaskRefresh);
                        cloudServiceHomeStatus.setText("取得できません。通信状態とRockstarアカウント連携を確認してください。");
                    }
                });
            }
        });
    }

    private void refreshCloudA2AAgents() {
        cloudA2aAgentList.removeAllViews();
        cloudA2aQuoteStatus.setText("所有者の接続済みエージェント一覧を取得中…");
        worker.execute(() -> {
            try {
                JSONObject response = new JSONObject(new ShellConnection(this).cloudA2AAgents());
                JSONArray agents = response.optJSONArray("agents");
                runOnUiThread(() -> {
                    if (isDestroyed()) return;
                    cloudA2aAgentList.removeAllViews();
                    if (agents == null) {
                        cloudA2aQuoteStatus.setText("エージェント一覧を確認できません。アカウント連携、Sky利用権、通信状態を確認してください。");
                        return;
                    }
                    if (agents.length() == 0) {
                        cloudA2aQuoteStatus.setText("接続済みエージェントはありません。Skyでエージェントを接続するとここに表示されます。");
                        return;
                    }
                    for (int i = 0; i < agents.length() && i < 30; i++) {
                        JSONObject agent = agents.optJSONObject(i);
                        if (agent == null) continue;
                        String id = agent.optString("id", "");
                        String name = agent.optString("agentName", "未確認エージェント");
                        String origin = agent.optString("origin", "");
                        String version = agent.optString("agentVersion", "");
                        if (id.isEmpty() || origin.isEmpty() || version.isEmpty()) continue;
                        button(cloudA2aAgentList, name + "  /  " + origin + "  /  v" + version + "  /  見積を確認",
                            () -> requestCloudA2APriceQuote(id));
                        label(cloudA2aAgentList, "エージェント Cardの機能・安全性は自己申告です。提供元署名済み見積を別途確認します。", 12);
                    }
                    cloudA2aQuoteStatus.setText("エージェントを選択してください。見積取得は依頼文を提供元へ共有しますが、有料実行は行いません。");
                });
            } catch (Exception failure) {
                runOnUiThread(() -> {
                    if (!isDestroyed()) cloudA2aQuoteStatus.setText(
                        "エージェント一覧を取得できません。オンライン状態、アカウント連携、Sky利用権を確認してください。");
                });
            }
        });
    }

    private void requestCloudA2APriceQuote(String agentId) {
        final String prompt = cloudA2aPrompt.getText().toString();
        final String currency = cloudA2aCurrency.getText().toString().trim().toUpperCase(java.util.Locale.ROOT);
        final Long capMinor = UsageCurrencyFormatter.parseMajorToMinor(cloudA2aBudget.getText().toString(), currency);
        if (prompt.trim().isEmpty() || prompt.getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 8_000 ||
                capMinor == null || capMinor < 1 || capMinor > 100_000_000L || !currency.matches("[A-Z]{3}")) {
            cloudA2aQuoteStatus.setText("依頼文、ISO通貨コード、最大額を確認してください。");
            return;
        }
        if (!cloudA2aQuoteDisclosureConsent.isChecked()) {
            cloudA2aQuoteStatus.setText("見積取得では依頼文を提供元へ送ります。共有への同意を確認してから再度選んでください。");
            return;
        }
        final String quoteRequestId = UUID.randomUUID().toString();
        final long expiresAt = System.currentTimeMillis() + 5L * 60 * 1000;
        final boolean consentToSharePrompt = cloudA2aQuoteDisclosureConsent.isChecked();
        cloudA2aVerifiedQuote = null;
        cloudA2aQuotedPrompt = null;
        cloudA2aPrepareDraftButton.setVisibility(View.GONE);
        cloudA2aQuoteStatus.setText("同意を記録して見積を取得し、提供元署名と依頼条件を端末内で検証しています…");
        worker.execute(() -> {
            try {
                JSONObject response = new JSONObject(new ShellConnection(this).requestCloudA2APriceQuote(
                    agentId, quoteRequestId, prompt, currency, capMinor, expiresAt,
                    consentToSharePrompt));
                if (!response.optBoolean("verified") || !response.optBoolean("quoteOnly") ||
                        response.optBoolean("executionAuthorized"))
                    throw new IllegalStateException("PRICE_QUOTE_NOT_VERIFIED");
                StringBuilder display = new StringBuilder();
                display.append("署名済み見積（端末内で署名・条件を検証済み）")
                    .append("\nProvider: ").append(response.optString("providerId"))
                    .append(" / エージェント: ").append(response.optString("agentName"))
                    .append(" v").append(response.optString("agentVersion"))
                    .append("\n見積額: ").append(UsageCurrencyFormatter.formatMinor(
                        response.optLong("estimateMinor", -1), currency, java.util.Locale.getDefault()))
                    .append(" / 最大額: ").append(UsageCurrencyFormatter.formatMinor(
                        response.optLong("maxAmountMinor", -1), currency, java.util.Locale.getDefault()))
                    .append("\n価格版: ").append(response.optString("pricingVersion"))
                    .append(" / 有効期限: ").append(android.text.format.DateFormat.format(
                        "yyyy-MM-dd HH:mm", response.optLong("expiresAt", 0)))
                    .append("\n内訳:");
                JSONArray usage = response.optJSONArray("usage");
                if (usage != null) for (int i = 0; i < usage.length() && i < 20; i++) {
                    JSONObject line = usage.optJSONObject(i);
                    if (line == null) continue;
                    display.append("\n・").append(line.optString("meter"))
                        .append(": ").append(line.optLong("quantity")).append(' ')
                        .append(line.optString("unit")).append(" × ")
                        .append(UsageCurrencyFormatter.formatMinor(line.optLong("unitPriceMinor", -1),
                            currency, java.util.Locale.getDefault()))
                        .append(" = ").append(UsageCurrencyFormatter.formatMinor(line.optLong("amountMinor", -1),
                            currency, java.util.Locale.getDefault()));
                }
                display.append("\n\nこの操作は見積のみです。エージェント実行、利用額の予約、請求は行っていません。");
                final String result = display.toString();
                runOnUiThread(() -> {
                    if (isDestroyed()) return;
                    cloudA2aVerifiedQuote = response;
                    cloudA2aQuotedPrompt = prompt;
                    cloudA2aQuotedCurrency = currency;
                    cloudA2aQuotedBudgetMinor = response.optLong("maxAmountMinor", capMinor);
                    cloudA2aQuotedAgentId = agentId;
                    cloudA2aQuoteStatus.setText(result);
                    updateA2APrepareButton();
                    refreshCloudServiceHome();
                });
            } catch (Exception failure) {
                runOnUiThread(() -> { if (!isDestroyed()) cloudA2aQuoteStatus.setText(
                    "見積を確認できません。署名鍵、エージェントの状態、通信を確認してください。依頼文を自動再送しません。見積要求ID: " + quoteRequestId); });
            }
        });
    }

    private void applyCloudServiceHome(JSONObject home) {
        String state = home.optString("state", "ready");
        if ("not_linked".equals(state)) {
            cloudTaskHandler.removeCallbacks(cloudTaskRefresh);
            applyDeviceLinkStatus(home);
            cloudServiceHomeStatus.setText("クラウドの状態を確認するにはRockstarアカウント連携が必要です。");
            return;
        }
        if (!"ready".equals(state)) {
            cloudTaskHandler.removeCallbacks(cloudTaskRefresh);
            entitlementClaimPanel.setVisibility(View.GONE);
            cloudServiceHomeStatus.setText("クラウドの状態を取得できません。オンライン状態を確認して再試行してください。");
            return;
        }
        entitlementClaimPanel.setVisibility(home.optBoolean("claimRedemptionAvailable") ? View.VISIBLE : View.GONE);
        renderCloudA2AParentJobs(home.optJSONArray("parentJobs"));
        JSONObject access = home.optJSONObject("access");
        JSONArray llm = home.optJSONArray("recentLlm");
        JSONArray agents = home.optJSONArray("recentAgents");
        boolean activeCloudWork = false;
        cloudTaskActions.removeAllViews();
        StringBuilder text = new StringBuilder();
        text.append("利用可能: Sky ").append(yes(access, "sky"))
            .append(" / Zema ").append(yes(access, "zema"))
            .append(" / Agents ").append(yes(access, "agents"));
        appendServiceEntitlements(text, home.optJSONArray("entitlements"));
        text.append("\nクラウドsi実行: ").append(home.optJSONObject("execution") != null &&
            home.optJSONObject("execution").optBoolean("invoiceVerified") ? "利用可能" : "準備中（課金未検証）");
        text.append("\n最近のクラウドsi: ");
        int shown = 0;
        if (llm != null) for (int i = 0; i < llm.length() && shown < 5; i++) {
            JSONObject item = llm.optJSONObject(i); if (item == null) continue;
            if (isCloudWorkActive(item.optString("queueState", item.optString("state")))) activeCloudWork = true;
            JSONObject rates = item.optJSONObject("rateCard");
            text.append("\n• ").append(SkyLanguage.executionState(item.optString("state")))
                .append(" — ").append(item.optString("model"))
                .append(" — 上限 ").append(UsageCurrencyFormatter.formatMinor(
                    item.optLong("maximumChargeMinor", 0), item.optString("currency"), java.util.Locale.getDefault()));
            text.append("\n  状態: ").append(llmQueueLabel(item.optString("queueState", "unknown")));
            JSONObject spending = item.optJSONObject("spending");
            if (spending != null && "usage_not_yet_final".equals(spending.optString("status"))) {
                if ("stream_estimate".equals(spending.optString("providerMeter")) &&
                        spending.has("currentEstimateMinor") && !spending.isNull("currentEstimateMinor"))
                    text.append(" / 実行中の暫定見積 ").append(UsageCurrencyFormatter.formatMinor(
                        spending.optLong("currentEstimateMinor"), spending.optString("currency", item.optString("currency")),
                        java.util.Locale.getDefault())).append("（提供元確定利用量の記録ではありません）");
                else text.append(" / 実行中の提供元使用額は未報告");
                text.append("、予約上限 ").append(UsageCurrencyFormatter.formatMinor(
                    spending.optLong("reservedMaximumMinor", 0), spending.optString("currency", item.optString("currency")),
                    java.util.Locale.getDefault()));
            }
            else if (spending != null && spending.has("currentChargeMinor") && !spending.isNull("currentChargeMinor"))
                text.append(" / 最終使用額 ").append(UsageCurrencyFormatter.formatMinor(
                    spending.optLong("currentChargeMinor"), spending.optString("currency", item.optString("currency")),
                    java.util.Locale.getDefault())).append("（請求確定ではありません）");
            // Price version stays in the stored quote; user-facing prices and limits remain visible.
            JSONObject price = item.optJSONObject("itemizedPrice");
            if (price != null && "priced".equals(price.optString("status")))
                text.append(" / 算定額 ").append(UsageCurrencyFormatter.formatMinor(
                    price.optLong("chargeMinor", 0), price.optString("currency"), java.util.Locale.getDefault()))
                    .append("（請求確定ではありません）");
            if (rates != null) {
                text.append("\n  単価 / 100万トークン（文章を分けて数える単位）: 入力 ").append(UsageCurrencyFormatter.formatRatePerMillionTokens(
                    rates.optLong("inputMinorMicrosPerMillionTokens", -1), rates.optString("currency"), java.util.Locale.getDefault()))
                    .append("、出力 ").append(UsageCurrencyFormatter.formatRatePerMillionTokens(
                        rates.optLong("outputMinorMicrosPerMillionTokens", -1), rates.optString("currency"), java.util.Locale.getDefault()));
            }
            if (item.optBoolean("resultSaved")) {
                text.append("\n  成果: ");
                String result = item.optString("result", "");
                text.append(result.length() > 500 ? result.substring(0, 500) + "…" : result);
            }
            shown++;
        }
        if (shown == 0) text.append("まだありません");
        int llmButtons = llm == null ? 0 : Math.min(5, llm.length());
        for (int i = 0; i < llmButtons; i++) {
            JSONObject item = llm.optJSONObject(i); if (item == null) continue;
            String id = item.optString("id", "");
            if (!id.isEmpty()) button(cloudTaskActions,
                "si明細・保存成果を開く — " + item.optString("model"),
                () -> fetchCloudTaskDetail("llm", id));
        }
        text.append("\n最近のエージェント作業: ");
        shown = 0;
        if (agents != null) for (int i = 0; i < agents.length() && shown < 5; i++) {
            JSONObject item = agents.optJSONObject(i); if (item == null) continue;
            if (isCloudWorkActive(item.optString("remoteState", item.optString("state")))) activeCloudWork = true;
            text.append("\n• ").append(item.optString("agentName"))
                .append(" — ").append(SkyLanguage.executionState(item.optString("remoteState", item.optString("state"))));
            if (!item.isNull("liveCumulativeAmountMinor"))
                text.append(" — 実行中 ").append(UsageCurrencyFormatter.formatMinor(
                    item.optLong("liveCumulativeAmountMinor"), item.optString("liveUsageCurrency"), java.util.Locale.getDefault()))
                    .append("（暫定provider報告額）");
            String id = item.optString("id", "");
            if (!id.isEmpty()) {
                button(cloudTaskActions, item.optString("agentName") + " の状態・使用量を開く",
                    () -> fetchCloudTaskDetail("agent-status", id));
                button(cloudTaskActions, item.optString("agentName") + " の成果を取得",
                    () -> fetchCloudTaskDetail("agent-result", id));
            }
            shown++;
        }
        if (shown == 0) text.append("まだありません");
        cloudServiceHomeStatus.setText(text.toString());
        cloudTaskHandler.removeCallbacks(cloudTaskRefresh);
        if (activityResumed && activeCloudWork) {
            int seconds = home.optInt("refreshAfterSeconds", 15);
            long delay = Math.max(10, Math.min(seconds, 120)) * 1000L;
            cloudTaskHandler.postDelayed(cloudTaskRefresh, delay);
        }
    }

    private static void appendServiceEntitlements(StringBuilder text, JSONArray entitlements) {
        text.append("\nRockstarOSサービス利用権: ");
        if (entitlements == null || entitlements.length() == 0) {
            text.append("このRockstar IDに登録なし（上の欄から購入claimを登録）");
            return;
        }
        int shown = Math.min(entitlements.length(), 5);
        for (int i = 0; i < shown; i++) {
            JSONObject item = entitlements.optJSONObject(i);
            if (item == null) continue;
            if (i > 0) text.append("; ");
            text.append(safeDisplayValue(item.optString("offerId", "SIM/eSIM"), 48))
                .append(" / ").append(entitlementFormFactor(item.optString("formFactor", "unknown")))
                .append(" / ").append(safeDisplayValue(item.optString("status", "unknown"), 24));
            JSONArray scopes = item.optJSONArray("scopes");
            if (scopes != null && scopes.length() > 0) {
                text.append(" [");
                int scopeCount = Math.min(scopes.length(), 8);
                for (int j = 0; j < scopeCount; j++) {
                    if (j > 0) text.append("・");
                    text.append(safeDisplayValue(scopes.optString(j, ""), 24));
                }
                text.append("]");
            }
            JSONObject profile = item.optJSONObject("serviceProfile");
            if (profile != null && "ready".equals(profile.optString("state"))) {
                text.append(" / 初期エージェント構成 ")
                    .append(safeDisplayValue(profile.optString("label", profile.optString("profileId", "Agent")), 48))
                    .append(" ").append(safeDisplayValue(profile.optString("version", ""), 24));
                JSONArray packages = profile.optJSONArray("packages");
                if (packages != null) {
                    int count = Math.min(packages.length(), 3);
                    for (int j = 0; j < count; j++) {
                        JSONObject pack = packages.optJSONObject(j);
                        if (pack == null) continue;
                        text.append(j == 0 ? " [" : "・")
                            .append(safeDisplayValue(pack.optString("name", pack.optString("packageKey", "Package")), 48));
                    }
                    if (packages.length() > 0) text.append("]");
                    if (profile.optInt("packageCount", packages.length()) > count)
                        text.append(" 他").append(profile.optInt("packageCount", packages.length()) - count).append("件");
                }
                text.append("（端末への導入・実行は本人確認後）");
            } else if (profile != null && "review_required".equals(profile.optString("state"))) {
                text.append(" / 初期エージェント構成のPackage要確認");
            }
        }
        if (entitlements.length() > shown) text.append("; 他").append(entitlements.length() - shown).append("件");
    }

    private void confirmEntitlementClaim() {
        String packageJson = entitlementClaimPackageInput.getText().toString().trim();
        try {
            if (packageJson.getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 16_384)
                throw new IllegalArgumentException("size");
            JSONObject envelope = new JSONObject(packageJson);
            JSONObject claim = envelope.optJSONObject("claim");
            String claimCode = envelope.optString("claimCode", "");
            if (envelope.length() != 2 || claim == null || !claimCode.matches("rsk_[A-Za-z0-9_-]{32,96}"))
                throw new IllegalArgumentException("shape");
            String offer = safeDisplayValue(claim.optString("offerId", "SIM/eSIMサービス"), 48);
            new android.app.AlertDialog.Builder(this)
                .setTitle("購入利用権を登録")
                .setMessage("Offer: " + offer + "\n\nこのclaimは一度登録するとこのRockstar IDに結び付きます。通信回線の開通やOSの導入は別状態です。")
                .setNegativeButton("戻る", null)
                .setPositiveButton("このIDに登録", (dialog, which) -> submitEntitlementClaim(packageJson))
                .show();
        } catch (Exception invalid) {
            entitlementClaimStatus.setText("購入claimの形式を確認してください。claimCodeは販売元から受け取ったJSONに含めてください。");
        }
    }

    private void submitEntitlementClaim(String packageJson) {
        entitlementClaimStatus.setText("Rockstar IDと署名を確認しています。結果不明時は自動再送しません…");
        worker.execute(() -> {
            try {
                JSONObject result = new JSONObject(new ShellConnection(this).claimRockstarServiceEntitlement(packageJson));
                String state = result.optString("state", "unknown");
                runOnUiThread(() -> {
                    if (isDestroyed()) return;
                    if ("registered".equals(state)) {
                        entitlementClaimPackageInput.setText("");
                        entitlementClaimStatus.setText(result.optBoolean("alreadyClaimed")
                            ? "このRockstar IDには登録済みです。"
                            : "利用権を登録しました。通信開通・端末OS導入とは別に確認できます。");
                        refreshCloudServiceHome();
                    } else if ("claim_rejected".equals(state)) {
                        entitlementClaimStatus.setText("claimが無効・期限切れ・別のRockstar IDで登録済みの可能性があります。販売元へ確認してください。");
                    } else if ("not_linked".equals(state)) {
                        applyCloudServiceHome(result);
                        entitlementClaimStatus.setText("Rockstar IDの有効な端末連携を確認できません。再接続してから、同じclaimを明示的に再試行できます。");
                    } else if ("invalid_package".equals(state)) {
                        entitlementClaimStatus.setText("購入claimのJSON形式を確認してください。");
                    } else {
                        entitlementClaimStatus.setText("接続または登録結果を確認できません。自動再送はしていません。同じclaimで状態を再確認してください。");
                    }
                });
            } catch (Exception failure) {
                runOnUiThread(() -> {
                    if (!isDestroyed()) entitlementClaimStatus.setText(
                        "登録結果を確認できません。自動再送はしていません。同じclaimはこのRockstar IDから明示的に再試行できます。");
                });
            }
        });
    }

    private static String entitlementFormFactor(String value) {
        switch (value) {
            case "physical_sim": return "物理SIM";
            case "esim": return "eSIM";
            case "service_only": return "サービス利用権のみ";
            default: return "種別確認中";
        }
    }

    private static String safeDisplayValue(String value, int maximumLength) {
        if (value == null || value.isEmpty()) return "不明";
        String compact = value.replaceAll("[\\p{Cntrl}]", " ").trim();
        return compact.length() > maximumLength ? compact.substring(0, maximumLength) + "…" : compact;
    }

    private static boolean isCloudWorkActive(String state) {
        return state != null && !state.isEmpty() &&
            !java.util.Set.of("completed", "remote_completed", "failed", "remote_failed",
                "rejected", "remote_rejected", "cancelled", "remote_cancelled",
                "cancelled_before_dispatch", "expired", "awaiting_approval", "not_running")
                .contains(state);
    }

    private void renderCloudA2AParentJobs(JSONArray parentJobs) {
        cloudA2aParentList.removeAllViews();
        boolean selectedStillAvailable = false;
        if (parentJobs == null || parentJobs.length() == 0) {
            cloudA2aSelectedParentId = null;
            cloudA2aSelectedParentTitle = null;
            cloudA2aParentSelection.setText("この仕事全体未選択");
            label(cloudA2aParentList, "エージェントに頼める作業中・成果の確認待ちのZema 仕事がありません。", 13);
            updateA2APrepareButton();
            return;
        }
        for (int i = 0; i < parentJobs.length() && i < 20; i++) {
            JSONObject job = parentJobs.optJSONObject(i);
            if (job == null) continue;
            String id = job.optString("id", "");
            String title = job.optString("title", "Zema job");
            String status = job.optString("status", "unknown");
            if (id.isEmpty()) continue;
            if (id.equals(cloudA2aSelectedParentId)) selectedStillAvailable = true;
            button(cloudA2aParentList, title + " / " + status + (id.equals(cloudA2aSelectedParentId) ? " ✓" : ""), () -> {
                cloudA2aSelectedParentId = id;
                cloudA2aSelectedParentTitle = title;
                cloudA2aParentSelection.setText("選択中: " + title + " / " + status);
                renderCloudA2AParentJobs(parentJobs);
            });
        }
        if (!selectedStillAvailable) {
            cloudA2aSelectedParentId = null;
            cloudA2aSelectedParentTitle = null;
            cloudA2aParentSelection.setText("この仕事全体未選択");
        }
        updateA2APrepareButton();
    }

    private void updateA2APrepareButton() {
        boolean quoteReady = cloudA2aVerifiedQuote != null && cloudA2aQuotedPrompt != null &&
            cloudA2aQuotedAgentId != null && cloudA2aVerifiedQuote.optBoolean("verified") &&
            cloudA2aVerifiedQuote.optBoolean("quoteOnly") && !cloudA2aVerifiedQuote.optBoolean("executionAuthorized") &&
            cloudA2aVerifiedQuote.optLong("expiresAt", 0) > System.currentTimeMillis();
        cloudA2aPrepareDraftButton.setVisibility(quoteReady && cloudA2aSelectedParentId != null ? View.VISIBLE : View.GONE);
    }

    private void prepareCloudA2ADelegation() {
        updateA2APrepareButton();
        if (cloudA2aPrepareDraftButton.getVisibility() != View.VISIBLE || cloudA2aVerifiedQuote == null) {
            cloudA2aQuoteStatus.setText("有効な署名済み見積とこの仕事全体を選んでください。");
            return;
        }
        String prompt = cloudA2aPrompt.getText().toString();
        if (!prompt.equals(cloudA2aQuotedPrompt) || !cloudA2aQuoteDisclosureConsent.isChecked()) {
            cloudA2aQuoteStatus.setText("見積後に依頼文が変更されています。依頼文の共有同意を確認し、見積を取り直してください。");
            return;
        }
        String currency = cloudA2aQuotedCurrency;
        long childCap = cloudA2aQuotedBudgetMinor;
        Long parentCap = UsageCurrencyFormatter.parseMajorToMinor(cloudA2aParentBudget.getText().toString(), currency);
        if (parentCap == null || parentCap < childCap) {
            cloudA2aQuoteStatus.setText("この仕事全体の上限は見積通貨で入力し、この依頼の上限以上にしてください。");
            return;
        }
        try {
            JSONObject quote = new JSONObject();
            for (String key : new String[] {"schema", "providerId", "keyId", "quoteId", "agentOrigin",
                    "agentName", "agentVersion", "requestSha256", "pricingVersion", "pricingSha256",
                    "currency", "estimateMinor", "maxAmountMinor", "issuedAt", "expiresAt", "usage", "signature"})
                if (cloudA2aVerifiedQuote.has(key)) quote.put(key, cloudA2aVerifiedQuote.get(key));
            long deadlineAt = quote.getLong("expiresAt");
            String id = UUID.randomUUID().toString();
            String messageId = UUID.randomUUID().toString();
            String idempotencyKey = UUID.randomUUID().toString();
            String inputSha = sha256(prompt);
            JSONObject draft = new JSONObject();
            draft.put("id", id); draft.put("parentJobId", cloudA2aSelectedParentId);
            draft.put("idempotencyKey", idempotencyKey); draft.put("messageId", messageId);
            draft.put("agentId", cloudA2aQuotedAgentId); draft.put("message", prompt);
            draft.put("budgetCurrency", currency); draft.put("budgetLimitMinor", childCap);
            draft.put("parentBudgetLimitMinor", parentCap); draft.put("deadlineAt", deadlineAt);
            draft.put("priceQuote", quote);
            saveA2ARecovery(cloudA2aSelectedParentId, idempotencyKey, inputSha);
            cloudA2aQuoteStatus.setText("条件を実行管理サービスで再検証し、クラウドに未実行のエージェントへの依頼案を保存中…");
            cloudA2aPrepareDraftButton.setEnabled(false);
            worker.execute(() -> {
                try {
                    JSONObject response = new JSONObject(new ShellConnection(this).prepareCloudA2ADelegation(draft.toString()));
                    boolean saved = response.optBoolean("nativeTermsVerified") &&
                        !response.optBoolean("executionStarted") && "awaiting_approval".equals(
                            response.optJSONObject("delegation") == null ? "" : response.optJSONObject("delegation").optString("state"));
                    runOnUiThread(() -> {
                        if (isDestroyed()) return;
                        cloudA2aPrepareDraftButton.setEnabled(true);
                        if (saved) {
                            clearA2ARecovery();
                            JSONObject delegation = response.optJSONObject("delegation");
                            cloudA2aCurrentDraft = draft;
                            cloudA2aWalletApprovalId = null;
                            cloudA2aHeldDelegationId = null;
                            cloudA2aPaidExecutionConsent.setChecked(false);
                            cloudA2aPaidExecutionConsent.setVisibility(View.VISIBLE);
                            cloudA2aWalletApprovalButton.setVisibility(View.VISIBLE);
                            cloudA2aWalletReserveButton.setVisibility(View.GONE);
                            cloudA2aWalletReleaseButton.setVisibility(View.GONE);
                            cloudA2aExecutionConsent.setChecked(false);
                            cloudA2aExecutionConsent.setVisibility(View.GONE);
                            cloudA2aBrokerProofButton.setVisibility(View.GONE);
                            cloudA2aQuoteStatus.setText("エージェントへの依頼案をクラウドに保存しました（" + delegation.optString("id") + "）。状態: 承認待ち。エージェント実行・利用額の予約・請求はまだ行っていません。利用額の予約を希望する場合は、チェック後に別途端末承認してください。");
                            refreshCloudServiceHome();
                        } else if (response.optBoolean("recoveryRequired") || "unknown".equals(response.optString("state"))) {
                            cloudA2aQuoteStatus.setText("保存結果を確認できません。再送せず、同じ照合キーで保存状態を確認してください。");
                            cloudA2aRecoverDraftButton.setVisibility(View.VISIBLE);
                        } else {
                            clearA2ARecovery();
                            cloudA2aQuoteStatus.setText("エージェントへの依頼案を保存できませんでした。上限、利用権、元の仕事の状態、見積有効期限を確認してください。エージェントへの送信は行っていません。");
                        }
                    });
                } catch (Exception failure) {
                    runOnUiThread(() -> {
                        if (isDestroyed()) return;
                        cloudA2aPrepareDraftButton.setEnabled(true);
                        cloudA2aQuoteStatus.setText("応答を受け取れませんでした。エージェントへの依頼案を再作成せず、同じ照合キーで保存状態を確認してください。");
                        cloudA2aRecoverDraftButton.setVisibility(View.VISIBLE);
                    });
                }
            });
        } catch (Exception invalid) {
            cloudA2aQuoteStatus.setText("見積条件を読み取れません。エージェントを選び直して見積を取得してください。");
        }
    }

    private void requestCloudA2AWalletApproval() {
        if (cloudA2aCurrentDraft == null || !cloudA2aPaidExecutionConsent.isChecked()) {
            cloudA2aQuoteStatus.setText("利用額の上限の予約を希望するチェックを入れてください。クラウド実行は承認されません。");
            return;
        }
        cloudA2aWalletApprovalButton.setEnabled(false);
        cloudA2aQuoteStatus.setText("クラウドの未実行エージェントへの依頼案と署名済み見積を再照合し、端末内利用額の上限の本人承認を準備中…");
        worker.execute(() -> {
            try {
                JSONObject response = new JSONObject(new ShellConnection(this)
                    .requestCloudA2AWalletReservation(cloudA2aCurrentDraft.toString()));
                String state = response.optString("state");
                runOnUiThread(() -> {
                    if (isDestroyed()) return;
                    cloudA2aWalletApprovalButton.setEnabled(true);
                    if ("awaiting_owner_confirmation".equals(state) || "owner_confirmed".equals(state)) {
                        cloudA2aWalletApprovalId = response.optString("approvalId", null);
                        cloudA2aWalletReserveButton.setVisibility(View.VISIBLE);
                        cloudA2aQuoteStatus.setText(("owner_confirmed".equals(state) ? "端末で本人承認済みです。" : "見積上限 " +
                            formatMoney(response.optLong("maximumMinor"), response.optString("currency")) +
                            " の利用額の予約を端末の本人確認画面で承認してください。") +
                            "確認後に「利用額の上限を予約」を押します。クラウド実行・請求はまだありません。");
                    } else {
                        cloudA2aQuoteStatus.setText("利用額の予約の本人承認を準備できませんでした（" + SkyLanguage.executionState(state) + "）。クラウド実行は行っていません。");
                    }
                });
            } catch (Exception failure) {
                runOnUiThread(() -> { if (!isDestroyed()) {
                    cloudA2aWalletApprovalButton.setEnabled(true);
                    cloudA2aQuoteStatus.setText("本人承認の準備結果を確認できません。状態を照合してから再操作してください。クラウド実行は行っていません。");
                }});
            }
        });
    }

    private void confirmCloudA2AWalletReservation() {
        if (cloudA2aCurrentDraft == null || cloudA2aWalletApprovalId == null ||
                !cloudA2aPaidExecutionConsent.isChecked()) {
            cloudA2aQuoteStatus.setText("利用額の予約には、保存済みエージェントへの依頼案、本人承認、予約希望の確認が必要です。");
            return;
        }
        cloudA2aWalletReserveButton.setEnabled(false);
        worker.execute(() -> {
            try {
                JSONObject response = new JSONObject(new ShellConnection(this).confirmCloudA2AWalletReservation(
                    cloudA2aCurrentDraft.toString(), cloudA2aWalletApprovalId));
                String state = response.optString("state");
                runOnUiThread(() -> {
                    if (isDestroyed()) return;
                    cloudA2aWalletReserveButton.setEnabled(true);
                    if ("reserved".equals(state) && !response.optBoolean("executionStarted")) {
                        cloudA2aHeldDelegationId = response.optString("delegationId", null);
                        cloudA2aWalletReleaseButton.setVisibility(View.VISIBLE);
                        cloudA2aExecutionConsent.setText("この依頼をクラウド エージェントへ渡し、圏外でも継続することに同意する（上限 " +
                            formatMoney(response.optLong("heldMinor"), response.optString("currency")) + "）。クラウド実行開始は次の別承認です。");
                        cloudA2aExecutionConsent.setChecked(false);
                        cloudA2aExecutionConsent.setVisibility(View.VISIBLE);
                        cloudA2aBrokerProofButton.setVisibility(View.VISIBLE);
                        cloudA2aQuoteStatus.setText("予算管理に " + formatMoney(response.optLong("heldMinor"), response.optString("currency")) +
                            " を予約しました。これは支払い確定でもクラウド実行でもありません。実行開始にはクラウド側の明示承認・実行管理サービス証明・実行接続が別途必要です。");
                    } else {
                        cloudA2aQuoteStatus.setText("利用額の予約は完了していません（" + SkyLanguage.executionState(state) + "）。クラウド実行は行っていません。");
                    }
                });
            } catch (Exception failure) {
                runOnUiThread(() -> { if (!isDestroyed()) {
                    cloudA2aWalletReserveButton.setEnabled(true);
                    cloudA2aQuoteStatus.setText("利用額の予約の結果を確定できません。再予約せず、同じエージェントへの依頼案で状態を再照合してください。");
                }});
            }
        });
    }

    private void releaseCloudA2AWalletReservation() {
        if (cloudA2aHeldDelegationId == null) return;
        cloudA2aWalletReleaseButton.setEnabled(false);
        worker.execute(() -> {
            try {
                JSONObject response = new JSONObject(new ShellConnection(this)
                    .releaseCloudA2AWalletReservation(cloudA2aHeldDelegationId));
                runOnUiThread(() -> {
                    if (isDestroyed()) return;
                    cloudA2aWalletReleaseButton.setEnabled(true);
                    if ("released".equals(response.optString("state"))) {
                        cloudA2aHeldDelegationId = null;
                        cloudA2aWalletReleaseButton.setVisibility(View.GONE);
                        cloudA2aExecutionConsent.setChecked(false);
                        cloudA2aExecutionConsent.setVisibility(View.GONE);
                        cloudA2aBrokerProofButton.setVisibility(View.GONE);
                        cloudA2aQuoteStatus.setText("クラウド実行前の利用額の予約を解除しました。クラウド実行・請求は行っていません。");
                    } else cloudA2aQuoteStatus.setText("利用額の予約を解除できませんでした（" + SkyLanguage.executionState(response.optString("state")) + "）。");
                });
            } catch (Exception failure) {
                runOnUiThread(() -> { if (!isDestroyed()) {
                    cloudA2aWalletReleaseButton.setEnabled(true);
                    cloudA2aQuoteStatus.setText("利用額の予約の解除結果を確認できません。状態を再照合してください。");
                }});
            }
        });
    }

    private void registerCloudA2ABrokerAuthorization() {
        if (cloudA2aCurrentDraft == null || cloudA2aHeldDelegationId == null ||
                !cloudA2aExecutionConsent.isChecked()) {
            cloudA2aQuoteStatus.setText("クラウド エージェント実行と圏外中の継続を許可する場合だけ、別途同意してください。");
            return;
        }
        cloudA2aBrokerProofButton.setEnabled(false);
        cloudA2aQuoteStatus.setText("同じ依頼・見積・利用額の予約・端末の本人確認情報を照合し、クラウド 実行管理サービス証明を登録しています。これはエージェントへ送信せず、実行も開始しません…");
        worker.execute(() -> {
            try {
                JSONObject response = new JSONObject(new ShellConnection(this)
                    .registerCloudA2ABrokerAuthorization(cloudA2aCurrentDraft.toString()));
                String state = response.optString("state");
                runOnUiThread(() -> {
                    if (isDestroyed()) return;
                    cloudA2aBrokerProofButton.setEnabled(true);
                    if ("broker_proof_registered".equals(state) && !response.optBoolean("executionStarted")) {
                        cloudA2aBrokerProofButton.setVisibility(View.GONE);
                        cloudA2aFinalApprovalButton.setVisibility(View.VISIBLE);
                        cloudA2aQuoteStatus.setText("端末署名実行管理サービス証明を同じ依頼の番号へ登録しました。まだエージェントへの依頼送信・実行・利用料確定は行っていません。クラウドに渡す最終承認は別操作です。");
                    } else if (response.optBoolean("recoveryRequired")) {
                        cloudA2aQuoteStatus.setText("実行管理サービス証明の登録結果が未確認です。同じ依頼の番号のクラウド状態を読み取り照合してから再操作してください。再送・実行はしていません。");
                    } else cloudA2aQuoteStatus.setText("実行管理サービス証明を登録できませんでした（" + SkyLanguage.executionState(state) + "）。クラウド実行は行っていません。");
                });
            } catch (Exception failure) {
                runOnUiThread(() -> { if (!isDestroyed()) {
                    cloudA2aBrokerProofButton.setEnabled(true);
                    cloudA2aQuoteStatus.setText("実行管理サービス証明の登録結果を確認できません。再送せず、同じ依頼の番号の登録状態を読み取り確認してください。");
                }});
            }
        });
    }

    private void confirmCloudA2AExecution() {
        if (cloudA2aCurrentDraft == null || cloudA2aHeldDelegationId == null ||
                !cloudA2aHeldDelegationId.equals(cloudA2aCurrentDraft.optString("id")) ||
                !cloudA2aExecutionConsent.isChecked()) {
            cloudA2aQuoteStatus.setText("同じエージェントへの依頼案・利用額の予約・圏外継続への同意を確認できません。");
            return;
        }
        long capMinor = cloudA2aCurrentDraft.optLong("budgetLimitMinor", -1);
        String currency = cloudA2aCurrentDraft.optString("currency", "");
        new AlertDialog.Builder(this)
            .setTitle("クラウド作業を最終承認")
            .setMessage("この依頼をクラウド エージェントへ送信します。端末が圏外でも作業は続き、再接続後に状態と結果を取得できます。\n\n利用額の上限: " +
                formatMoney(capMinor, currency) + "\nこの仕事全体全体の上限: " +
                formatMoney(cloudA2aCurrentDraft.optLong("parentBudgetLimitMinor", -1), currency) +
                "\n上限超過には別の明示承認が必要です。")
            .setNegativeButton("戻る", null)
            .setPositiveButton("この上限でクラウド作業を承認", (dialog, which) -> submitCloudA2AExecutionApproval())
            .show();
    }

    private void submitCloudA2AExecutionApproval() {
        cloudA2aFinalApprovalButton.setEnabled(false);
        cloudA2aQuoteStatus.setText("同じ依頼の番号をクラウドへ一度だけ承認要求しています。結果不明時も自動再送しません…");
        worker.execute(() -> {
            try {
                JSONObject response = new JSONObject(new ShellConnection(this)
                    .approveCloudA2ADelegation(cloudA2aCurrentDraft.toString()));
                runOnUiThread(() -> renderCloudA2AExecutionState(response));
            } catch (Exception failure) {
                runOnUiThread(() -> {
                    if (isDestroyed()) return;
                    cloudA2aFinalApprovalButton.setEnabled(false);
                    cloudA2aExecutionRecoveryButton.setVisibility(View.VISIBLE);
                    cloudA2aQuoteStatus.setText("クラウド承認の結果を確認できません。二重実行を防ぐため再送せず、同じ依頼の番号の状態を読み取り確認してください。");
                });
            }
        });
    }

    private void recoverCloudA2AExecution() {
        if (cloudA2aCurrentDraft == null || cloudA2aHeldDelegationId == null) {
            cloudA2aQuoteStatus.setText("状態照合に必要な依頼の番号がありません。");
            return;
        }
        cloudA2aExecutionRecoveryButton.setEnabled(false);
        worker.execute(() -> {
            try {
                JSONObject response = new JSONObject(new ShellConnection(this)
                    .recoverCloudA2AExecution(cloudA2aCurrentDraft.toString()));
                runOnUiThread(() -> {
                    cloudA2aExecutionRecoveryButton.setEnabled(true);
                    renderCloudA2AExecutionState(response);
                });
            } catch (Exception failure) {
                runOnUiThread(() -> {
                    if (isDestroyed()) return;
                    cloudA2aExecutionRecoveryButton.setEnabled(true);
                    cloudA2aQuoteStatus.setText("照合できませんでした。再送せず、通信復旧後に同じ依頼の番号を再照合してください。");
                });
            }
        });
    }

    private void renderCloudA2AExecutionState(JSONObject response) {
        if (isDestroyed()) return;
        String state = response.optString("state", "unknown");
        if ("wallet_settled".equals(state)) {
            cloudA2aFinalApprovalButton.setVisibility(View.GONE);
            cloudA2aExecutionRecoveryButton.setVisibility(View.VISIBLE);
            cloudA2aWalletReleaseButton.setVisibility(View.GONE);
            cloudA2aQuoteStatus.setText(settledA2AReadbackText(response));
        } else if ("cloud_accepted".equals(state)) {
            cloudA2aFinalApprovalButton.setVisibility(View.GONE);
            cloudA2aExecutionRecoveryButton.setVisibility(View.VISIBLE);
            cloudA2aWalletReleaseButton.setVisibility(View.GONE);
            cloudA2aQuoteStatus.setText("クラウドが承認を受理しました（" + SkyLanguage.executionState(response.optString("cloudState")) + "）。端末側利用額の上限を「" +
                SkyLanguage.executionState(response.optString("walletState")) + "」として保護しています。これは提供元請求の実証ではありません。状態・明細は再接続後も同じ依頼の番号で照合できます。");
        } else if ("awaiting_cloud_approval".equals(state)) {
            cloudA2aExecutionRecoveryButton.setVisibility(View.GONE);
            cloudA2aFinalApprovalButton.setVisibility(View.VISIBLE);
            cloudA2aFinalApprovalButton.setEnabled(true);
            cloudA2aQuoteStatus.setText("クラウドはまだ承認を受理していません。読み取り照合のみで、実行・請求は確認されていません。実行する場合はボタンから明示的に承認してください。");
        } else if ("cloud_not_dispatched".equals(state)) {
            cloudA2aExecutionRecoveryButton.setVisibility(View.GONE);
            cloudA2aFinalApprovalButton.setVisibility(View.GONE);
            cloudA2aWalletReleaseButton.setVisibility(View.VISIBLE);
            cloudA2aQuoteStatus.setText("クラウド状態は " + SkyLanguage.executionState(response.optString("cloudState")) + " で、実行開始前に終了しています。利用額の予約の解除が可能です。");
        } else if ("unknown".equals(state)) {
            cloudA2aFinalApprovalButton.setVisibility(View.GONE);
            cloudA2aExecutionRecoveryButton.setVisibility(View.VISIBLE);
            cloudA2aWalletReleaseButton.setVisibility(View.GONE);
            cloudA2aQuoteStatus.setText("クラウドと端末の利用額管理の状態を確定できません。保存済みの予算管理状態を変更せず、同じ依頼の番号の状態を照合してください。");
        } else {
            cloudA2aFinalApprovalButton.setEnabled(true);
            cloudA2aQuoteStatus.setText("クラウド承認状態を確認できません（" + SkyLanguage.executionState(state) + "）。実行の有無は未確認です。");
        }
    }

    private String formatMoney(long minor, String currency) {
        return UsageCurrencyFormatter.formatMinor(minor, currency, Locale.JAPAN);
    }

    private String settledA2AReadbackText(JSONObject response) {
        return "保存済みの精算明細を照合しました。精算額 " +
            formatMoney(response.optLong("settledMinor"), response.optString("currency")) +
            " / 予約から解放済み " + formatMoney(response.optLong("releasedMinor"), response.optString("currency")) +
            "。追加の実行・予約・精算・解除は行っていません。";
    }

    private static String safeState(String state) {
        return state == null || !state.matches("[A-Za-z0-9_-]{1,48}") ? "unknown" : state;
    }

    private void recoverCloudA2ADelegation() {
        if (cloudA2aRecoveryParentId == null || cloudA2aRecoveryIdempotencyKey == null || cloudA2aRecoveryInputSha256 == null) {
            cloudA2aQuoteStatus.setText("照合用情報がありません。未確認の作業を再送せず、この仕事全体の状態を更新してください。");
            return;
        }
        cloudA2aQuoteStatus.setText("前回と同じ仕事と入力内容で保存状態を照合中（読み取りのみ）…");
        worker.execute(() -> {
            try {
                JSONObject response = new JSONObject(new ShellConnection(this).recoverCloudA2ADelegation(
                    cloudA2aRecoveryParentId, cloudA2aRecoveryIdempotencyKey, cloudA2aRecoveryInputSha256));
                JSONObject delegation = response.optJSONObject("delegation");
                runOnUiThread(() -> {
                    if (isDestroyed()) return;
                    if (delegation == null) {
                        cloudA2aQuoteStatus.setText("クラウドに一致するエージェントへの依頼案は見つかりませんでした。自動再送はしません。必要なら新しい見積から作成してください。");
                        return;
                    }
                    String state = delegation.optString("state", "unknown");
                    cloudA2aQuoteStatus.setText("エージェントへの依頼案を照合しました: " + delegation.optString("id") + " / " + SkyLanguage.executionState(state) +
                        ("awaiting_approval".equals(state) ? "。まだ実行されていません。" : "。クラウド側で状態が進んでいるため、再承認・再送は行いません。"));
                    clearA2ARecovery();
                    refreshCloudServiceHome();
                });
            } catch (Exception failure) {
                runOnUiThread(() -> { if (!isDestroyed()) cloudA2aQuoteStatus.setText(
                    "照合できませんでした。キーを維持しました。通信復旧後に同じ照合を再試行してください。"); });
            }
        });
    }

    private void restoreA2ARecovery() {
        android.content.SharedPreferences preferences = getSharedPreferences("a2a_delegation_recovery", MODE_PRIVATE);
        cloudA2aRecoveryParentId = preferences.getString("parentJobId", null);
        cloudA2aRecoveryIdempotencyKey = preferences.getString("idempotencyKey", null);
        cloudA2aRecoveryInputSha256 = preferences.getString("inputSha256", null);
        boolean pending = cloudA2aRecoveryParentId != null && cloudA2aRecoveryIdempotencyKey != null && cloudA2aRecoveryInputSha256 != null;
        cloudA2aRecoverDraftButton.setVisibility(pending ? View.VISIBLE : View.GONE);
        if (pending && cloudA2aQuoteStatus != null)
            cloudA2aQuoteStatus.setText("前回のエージェントへの依頼案の結果が未確認です。再送せず、保存状態を照合してください。");
    }

    private void saveA2ARecovery(String parentId, String idempotency, String inputSha) {
        cloudA2aRecoveryParentId = parentId; cloudA2aRecoveryIdempotencyKey = idempotency; cloudA2aRecoveryInputSha256 = inputSha;
        boolean persisted = getSharedPreferences("a2a_delegation_recovery", MODE_PRIVATE).edit().putString("parentJobId", parentId)
            .putString("idempotencyKey", idempotency).putString("inputSha256", inputSha).commit();
        if (!persisted) throw new IllegalStateException("A2A_RECOVERY_KEY_PERSIST_FAILED");
        cloudA2aRecoverDraftButton.setVisibility(View.VISIBLE);
    }

    private void clearA2ARecovery() {
        cloudA2aRecoveryParentId = null; cloudA2aRecoveryIdempotencyKey = null; cloudA2aRecoveryInputSha256 = null;
        getSharedPreferences("a2a_delegation_recovery", MODE_PRIVATE).edit().clear().apply();
        cloudA2aRecoverDraftButton.setVisibility(View.GONE);
    }

    private static String sha256(String value) throws Exception {
        byte[] digest = java.security.MessageDigest.getInstance("SHA-256").digest(value.getBytes(java.nio.charset.StandardCharsets.UTF_8));
        StringBuilder hex = new StringBuilder(64);
        for (byte item : digest) hex.append(String.format(java.util.Locale.ROOT, "%02x", item & 0xff));
        return hex.toString();
    }

    private void fetchCloudTaskDetail(String kind, String id) {
        cloudTaskDetailStatus.setText("選択したクラウド作業の情報を取得中…");
        cloudTaskDetailActions.removeAllViews();
        worker.execute(() -> {
            try {
                String response = new ShellConnection(this).cloudTaskDetail(kind, id);
                JSONObject parsed = new JSONObject(response);
                String rendered = formatCloudTaskDetail(kind, parsed);
                runOnUiThread(() -> {
                    if (!isDestroyed()) {
                        cloudTaskDetailStatus.setText(rendered);
                        renderCloudTaskDetailActions(kind, id, parsed);
                    }
                });
            } catch (Exception failure) {
                runOnUiThread(() -> { if (!isDestroyed()) cloudTaskDetailStatus.setText(
                    "情報を取得できません。通信、アカウント連携、または成果の有無を確認してください。"); });
            }
        });
    }

    private void renderCloudTaskDetailActions(String kind, String id, JSONObject detail) {
        cloudTaskDetailActions.removeAllViews();
        if (!"agent-status".equals(kind)) return;
        JSONObject delegation = detail.optJSONObject("delegation");
        if (delegation == null) return;
        button(cloudTaskDetailActions, "状態・利用量を読み直す", () -> fetchCloudTaskDetail(kind, id));
        String state = delegation.optString("state", "unknown");
        if (java.util.Set.of("awaiting_approval", "prepared", "dispatching", "dispatch_submitting",
                "indeterminate", "submitted", "working", "awaiting_remote_input", "cancel_requested",
                "cancel_submitting", "cancel_unconfirmed", "remote_completed", "remote_cancelled",
                "remote_failed", "remote_rejected").contains(state))
            button(cloudTaskDetailActions, "同じ依頼の番号のクラウド・端末の利用額管理状態を照合",
                () -> recoverCloudA2AFromTaskDetail(id));
        if (!java.util.Set.of("awaiting_approval", "prepared", "dispatching", "dispatch_submitting",
                "indeterminate", "submitted", "working", "awaiting_remote_input").contains(state)) return;
        button(cloudTaskDetailActions, "クラウド作業の停止を依頼", () -> confirmCloudA2ACancellation(id));
    }

    private void recoverCloudA2AFromTaskDetail(String delegationId) {
        cloudTaskDetailStatus.setText("同じ依頼の番号のクラウド状態と端末に保存された利用額の予約を照合中（読み取りのみ）…");
        cloudTaskDetailActions.removeAllViews();
        worker.execute(() -> {
            try {
                JSONObject request = new JSONObject(); request.put("id", delegationId);
                JSONObject response = new JSONObject(new ShellConnection(this)
                    .recoverCloudA2AExecution(request.toString()));
                String state = response.optString("state", "unknown");
                runOnUiThread(() -> {
                    if (isDestroyed()) return;
                    String detail = "同じ依頼の番号 " + delegationId + " / Cloud " +
                        SkyLanguage.executionState(response.optString("cloudState")) + " / 端末の利用額管理 " +
                        SkyLanguage.executionState(response.optString("walletState"));
                    if ("wallet_settled".equals(state)) {
                        cloudTaskDetailStatus.setText(detail + "。" + settledA2AReadbackText(response));
                    } else if ("awaiting_cloud_approval".equals(state)) {
                        cloudTaskDetailStatus.setText(detail + "。クラウド実行開始前です。元の予算予約は確認済みで、再送・再承認はしていません。");
                    } else if ("cloud_accepted".equals(state)) {
                        cloudTaskDetailStatus.setText(detail + "。同じクラウド作業を照合しました。利用額の予約の状態を同期し、再送はしていません。");
                    } else if ("cloud_not_dispatched".equals(state)) {
                        cloudTaskDetailStatus.setText(detail + "。クラウド側では実行開始前に終了しています。利用額の予約はまだ解除していません。");
                        button(cloudTaskDetailActions, "実行前の利用額の予約を解除",
                            () -> releaseRecoveredA2ABudget(delegationId));
                    } else {
                        cloudTaskDetailStatus.setText(detail + "。条件または状態を照合できないため、保存済みの予算管理状態を変更しません。後で同じIDを再確認してください。");
                    }
                    button(cloudTaskDetailActions, "状態・利用量を読み直す", () -> fetchCloudTaskDetail("agent-status", delegationId));
                });
            } catch (Exception unavailable) {
                runOnUiThread(() -> { if (!isDestroyed()) cloudTaskDetailStatus.setText(
                    "同じ依頼の番号を照合できませんでした。端末利用額の予約を変更せず、通信復旧後に再試行してください。"); });
            }
        });
    }

    private void releaseRecoveredA2ABudget(String delegationId) {
        cloudTaskDetailStatus.setText("クラウドでまだ送信していないことと同じ依頼の番号の利用額の予約を再照合し、予約解除を要求しています…");
        cloudTaskDetailActions.removeAllViews();
        worker.execute(() -> {
            try {
                JSONObject response = new JSONObject(new ShellConnection(this)
                    .releaseCloudA2AWalletReservation(delegationId));
                runOnUiThread(() -> {
                    if (isDestroyed()) return;
                    if ("released".equals(response.optString("state"))) {
                        cloudTaskDetailStatus.setText("実行前の利用額の予約を解除しました。クラウド作業の送信・請求は行っていません。");
                        button(cloudTaskDetailActions, "クラウド状態を読み直す",
                            () -> fetchCloudTaskDetail("agent-status", delegationId));
                    } else {
                        cloudTaskDetailStatus.setText("利用額の予約を解除できませんでした（" +
                            SkyLanguage.executionState(response.optString("state")) + "）。クラウド状態を変更せず予約を保持しています。");
                        button(cloudTaskDetailActions, "状態・利用量を読み直す",
                            () -> fetchCloudTaskDetail("agent-status", delegationId));
                    }
                });
            } catch (Exception unavailable) {
                runOnUiThread(() -> { if (!isDestroyed()) cloudTaskDetailStatus.setText(
                    "解除結果を確認できません。自動再送せず、クラウドと予算管理を同じ依頼の番号で再照合してください。"); });
            }
        });
    }

    private void confirmCloudA2ACancellation(String delegationId) {
        new AlertDialog.Builder(this)
            .setTitle("クラウド作業の停止を依頼")
            .setMessage("停止要求をクラウドへ一度送ります。要求を受け付けた状態と、相手エージェントで停止を確認した状態は別です。結果不明時は自動再送せず、状態を読み直します。利用済み料金が残る場合があります。")
            .setNegativeButton("戻る", null)
            .setPositiveButton("停止を依頼", (dialog, which) -> sendCloudA2ACancellation(delegationId))
            .show();
    }

    private void sendCloudA2ACancellation(String delegationId) {
        cloudTaskDetailActions.removeAllViews();
        cloudTaskDetailStatus.setText("停止要求をクラウドへ一度送っています。相手側停止は読戻しまで未確認です…");
        worker.execute(() -> {
            try {
                JSONObject response = new JSONObject(new ShellConnection(this)
                    .cancelCloudA2ADelegation(delegationId));
                String state = response.optString("state", "unknown");
                String cloudState = safeState(response.optString("cloudState"));
                runOnUiThread(() -> {
                    if (isDestroyed()) return;
                    if ("stop_confirmed".equals(state)) {
                        cloudTaskDetailStatus.setText("cancelled_before_dispatch".equals(cloudState)
                            ? "クラウドは送信前に仕事を取り消しました（" + SkyLanguage.executionState(cloudState) + "）。エージェント実行は始まっていません。"
                            : "相手エージェントから停止済み状態「" + SkyLanguage.executionState(cloudState) + "」を読み取り確認しました。");
                        button(cloudTaskDetailActions, "最終状態・利用明細を読む", () -> fetchCloudTaskDetail("agent-status", delegationId));
                    } else if ("cancellation_requested".equals(state)) {
                        cloudTaskDetailStatus.setText("クラウドに停止要求を記録しました（" + SkyLanguage.executionState(cloudState) + "）。相手エージェントの停止はまだ確認できていません。利用量・結果は状態を再取得して確認してください。");
                        button(cloudTaskDetailActions, "停止結果を読み直す", () -> fetchCloudTaskDetail("agent-status", delegationId));
                    } else if ("cancellation_unconfirmed".equals(state) || response.optBoolean("recoveryRequired")) {
                        cloudTaskDetailStatus.setText("停止要求の相手側結果は未確認です（" + SkyLanguage.executionState(cloudState) + "）。二重操作を避けるため再送しません。読み取りで状態を再確認してください。");
                        button(cloudTaskDetailActions, "状態だけを読み直す", () -> fetchCloudTaskDetail("agent-status", delegationId));
                    } else if ("cancel_not_accepted".equals(state)) {
                        cloudTaskDetailStatus.setText("クラウドで停止要求を確認できませんでした。作業状態「" + SkyLanguage.executionState(cloudState) + "」を維持しています。明示的にもう一度依頼するか、状態を読み直してください。");
                        button(cloudTaskDetailActions, "状態を読み直す", () -> fetchCloudTaskDetail("agent-status", delegationId));
                        if (java.util.Set.of("awaiting_approval", "prepared", "dispatching", "dispatch_submitting",
                                "indeterminate", "submitted", "working", "awaiting_remote_input").contains(cloudState))
                            button(cloudTaskDetailActions, "停止を明示的にもう一度依頼", () -> confirmCloudA2ACancellation(delegationId));
                    } else if ("already_terminal".equals(state)) {
                        cloudTaskDetailStatus.setText("作業はすでに終了状態です（" + SkyLanguage.executionState(cloudState) + "）。停止要求は追加していません。");
                        button(cloudTaskDetailActions, "最終状態・利用明細を読む", () -> fetchCloudTaskDetail("agent-status", delegationId));
                    } else {
                        cloudTaskDetailStatus.setText("停止結果が不明です。状態「" + SkyLanguage.executionState(cloudState) + "」を読み直してください。停止要求は自動再送していません。");
                        button(cloudTaskDetailActions, "状態だけを読み直す", () -> fetchCloudTaskDetail("agent-status", delegationId));
                    }
                });
            } catch (Exception failure) {
                runOnUiThread(() -> {
                    if (isDestroyed()) return;
                    cloudTaskDetailStatus.setText("停止要求の応答を確認できません。再送せず、状態を読み直してください。");
                    button(cloudTaskDetailActions, "状態だけを読み直す", () -> fetchCloudTaskDetail("agent-status", delegationId));
                });
            }
        });
    }

    private String formatCloudTaskDetail(String kind, JSONObject root) throws Exception {
        StringBuilder text = new StringBuilder();
        if ("llm".equals(kind)) {
            JSONObject execution = root.optJSONObject("execution");
            if (execution == null) return "作業の状態や成果を確認できません。同じ操作を重ねず、最新の状態を読み直してください。";
            text.append("クラウドsiの依頼\n状態: ")
                .append(llmQueueLabel(root.optString("queueState", execution.optString("state", "unknown"))))
                .append("\nモデル: ").append(execution.optJSONObject("quote") == null ? "不明"
                    : execution.optJSONObject("quote").optJSONObject("ceiling") == null ? "不明"
                    : execution.optJSONObject("quote").optJSONObject("ceiling").optString("modelId", "不明"));
            JSONObject spending = execution.optJSONObject("spending");
            if (spending != null) {
                String currency = spending.optString("currency", "USD");
                if (spending.has("reservedMaximumMinor") && spending.optLong("reservedMaximumMinor") > 0)
                    text.append("\n予約上限: ").append(UsageCurrencyFormatter.formatMinor(
                        spending.optLong("reservedMaximumMinor"), currency, java.util.Locale.getDefault()));
                if (spending.has("currentChargeMinor") && !spending.isNull("currentChargeMinor"))
                    text.append("\n最終使用額: ").append(UsageCurrencyFormatter.formatMinor(
                        spending.optLong("currentChargeMinor"), currency, java.util.Locale.getDefault()));
                if ("usage_not_yet_final".equals(spending.optString("status"))) {
                    if ("stream_estimate".equals(spending.optString("providerMeter")) &&
                            spending.has("currentEstimateMinor") && !spending.isNull("currentEstimateMinor"))
                        text.append("\n実行中の暫定見積: ").append(UsageCurrencyFormatter.formatMinor(
                            spending.optLong("currentEstimateMinor"), currency, java.util.Locale.getDefault()))
                            .append("（依頼入力上限＋受信済み出力UTF-8 byte÷3の概算。提供元確定利用量の記録ではありません）");
                    else text.append("\n実行中の提供元使用額: 未報告");
                    text.append("\n予約上限: ").append(UsageCurrencyFormatter.formatMinor(
                        spending.optLong("reservedMaximumMinor", -1), currency, java.util.Locale.getDefault()));
                }
                text.append("\n請求照合: ").append(spending.optBoolean("invoiceVerified") ? "確認済み" : "未確認");
            }
            JSONObject price = execution.optJSONObject("price");
            if (price != null && "priced".equals(price.optString("status"))) {
                text.append("\n確定した提供元利用量の算定額: ").append(UsageCurrencyFormatter.formatMinor(
                    price.optLong("chargeMinor", -1), price.optString("currency", ""), java.util.Locale.getDefault()))
                    .append("（請求確定とは別）");
                appendRemoteAiUsageLines(text, price, price.optString("currency", ""));
            }
            String result = execution.optString("resultText", "");
            if (!result.isEmpty()) text.append("\n\n成果\n").append(result.length() > 4_000 ? result.substring(0, 4_000) + "…" : result);
            else if (!execution.optBoolean("saveResult")) text.append("\n成果は保存されていません。");
            return text.toString();
        }
        if ("agent-status".equals(kind)) {
            JSONObject delegation = root.optJSONObject("delegation");
            if (delegation == null) return "作業の状態や成果を確認できません。同じ操作を重ねず、最新の状態を読み直してください。";
            text.append("エージェントのクラウド作業\nエージェント: ").append(delegation.optString("targetAgentName", "不明"))
                .append("\n状態: ").append(SkyLanguage.executionState(delegation.optString("remoteState", delegation.optString("state", "unknown"))));
            String taskCurrency = delegation.optString("budgetCurrency", "");
            text.append("\nこのエージェント依頼の上限: ").append(UsageCurrencyFormatter.formatMinor(
                delegation.optLong("budgetLimitMinor", -1), taskCurrency, java.util.Locale.getDefault()))
                .append("\nこの仕事全体全体の上限: ").append(UsageCurrencyFormatter.formatMinor(
                    delegation.optLong("parentBudgetLimitMinor", -1), taskCurrency, java.util.Locale.getDefault()));
            JSONObject live = root.optJSONObject("liveUsageSnapshot");
            if (live != null) {
                String currency = live.optString("currency", "");
                long amount = live.optLong("cumulativeAmountMinor", -1);
                text.append("\n実行中の暫定使用額: ").append(UsageCurrencyFormatter.formatMinor(
                    amount, currency, java.util.Locale.getDefault()))
                    .append("（署名済み提供元報告、請求・最終確定前）")
                    .append("\n計測版: ").append(safeUsageLabel(live.optString("pricingVersion", "")))
                    .append(" / 連番: ").append(live.optLong("sequence", -1));
                appendProviderUsageLines(text, live.optJSONObject("snapshot"), currency, amount);
            } else if (!terminalA2AState(delegation.optString("state"))) {
                String currency = delegation.optString("budgetCurrency", "");
                long cap = delegation.optLong("budgetLimitMinor", -1);
                text.append("\n現在の提供元使用額: まだ報告されていません")
                    .append("\n許可上限: ").append(UsageCurrencyFormatter.formatMinor(
                        cap, currency, java.util.Locale.getDefault()))
                    .append("（現在額の報告ではありません）");
            }
            JSONObject receipt = root.optJSONObject("usageReceipt");
            if (receipt != null) {
                String currency = receipt.optString("currency", "");
                long amount = receipt.optLong("amountMinor", -1);
                text.append("\n提供元署名済み最終利用額: ").append(UsageCurrencyFormatter.formatMinor(
                    amount, currency, java.util.Locale.getDefault()))
                    .append("（プラットフォーム請求・支払確定とは別）")
                    .append("\n利用明細ID: ").append(safeUsageLabel(receipt.optString("providerReference", "")));
                appendProviderUsageLines(text, receipt.optJSONObject("receipt"), currency, amount);
            }
            JSONArray events = root.optJSONArray("events");
            if (events != null && events.length() > 0) {
                text.append("\n最近の進捗:");
                for (int i = 0; i < events.length() && i < 5; i++) {
                    JSONObject event = events.optJSONObject(i);
                    if (event == null) continue;
                    text.append("\n・").append("進み具合の更新")
                        .append(" — ").append(SkyLanguage.executionState(event.optString("toState", "unknown")));
                }
            }
            return text.toString();
        }
        if ("agent-result".equals(kind)) {
            JSONArray artifacts = root.optJSONArray("artifacts");
            if (artifacts == null || artifacts.length() == 0) return "保存された成果はまだありません。";
            text.append("保存されたエージェント成果");
            for (int i = 0; i < artifacts.length() && i < 5; i++) {
                JSONObject artifact = artifacts.optJSONObject(i);
                if (artifact == null) continue;
                JSONObject document = artifact.optJSONObject("document");
                text.append("\n\n成果 ").append(i + 1).append("\n").append(
                    document == null ? "成果の形式を確認できません。" : SkyResultText.read(document.toString()));
            }
            return text.length() > 8_000 ? text.substring(0, 8_000) + "…" : text.toString();
        }
        return "作業の状態や成果を確認できません。同じ操作を重ねず、最新の状態を読み直してください。";
    }

    private static boolean terminalA2AState(String state) {
        return "remote_completed".equals(state) || "remote_failed".equals(state) ||
            "remote_rejected".equals(state) || "remote_cancelled".equals(state) ||
            "cancelled_before_dispatch".equals(state) || "expired".equals(state);
    }

    private static String safeUsageLabel(String value) {
        return value != null && value.matches("[A-Za-z0-9._:-]{1,64}") ? value : "確認不可";
    }

    private void appendRemoteAiUsageLines(StringBuilder text, JSONObject price, String currency) {
        JSONArray items = price.optJSONArray("items");
        if (items == null || items.length() < 1 || items.length() > 8 || !currency.matches("[A-Z]{3}")) {
            text.append("\n利用量内訳: 取得できません");
            return;
        }
        text.append("\n提供元利用量内訳:");
        for (int i = 0; i < items.length(); i++) {
            JSONObject item = items.optJSONObject(i);
            if (item == null || !item.optString("category", "").matches("[A-Za-z-]{1,32}")) {
                text.append("\n利用量内訳: データを検証できません");
                return;
            }
            long tokens = item.optLong("tokens", -1);
            long rate = item.optLong("rateMinorMicrosPerMillionTokens", -1);
            if (tokens < 0 || rate < 0) {
                text.append("\n利用量内訳: データを検証できません");
                return;
            }
            text.append("\n・").append(item.optString("category"))
                .append(" — ").append(tokens).append(" tokens — ")
                .append(UsageCurrencyFormatter.formatRatePerMillionTokens(rate, currency, java.util.Locale.getDefault()))
                .append(" / 100万トークン（文章を分けて数える単位）");
        }
    }

    private void appendProviderUsageLines(StringBuilder text, JSONObject signedDocument,
            String currency, long expectedTotalMinor) {
        JSONArray lines = signedDocument == null ? null : signedDocument.optJSONArray("usage");
        if (lines == null || lines.length() < 1 || lines.length() > 32 ||
                !currency.matches("[A-Z]{3}") || expectedTotalMinor < 0) {
            text.append("\n利用量内訳: 取得できません");
            return;
        }
        long total = 0;
        for (int i = 0; i < lines.length(); i++) {
            JSONObject line = lines.optJSONObject(i);
            if (line == null || !line.optString("meter", "").matches("[A-Za-z0-9._:-]{1,64}") ||
                    !line.optString("unit", "").matches("[A-Za-z0-9._:-]{1,64}")) {
                text.append("\n利用量内訳: データを検証できません");
                return;
            }
            long quantity = line.optLong("quantity", -1), amount = line.optLong("amountMinor", -1);
            if (quantity < 0 || amount < 0 || total > Long.MAX_VALUE - amount) {
                text.append("\n利用量内訳: データを検証できません");
                return;
            }
            total += amount;
        }
        if (total != expectedTotalMinor) {
            text.append("\n利用量内訳: 合計が一致しないため表示しません");
            return;
        }
        text.append("\n利用量内訳:");
        for (int i = 0; i < lines.length(); i++) {
            JSONObject line = lines.optJSONObject(i);
            text.append("\n・").append(line.optString("meter"))
                .append(" — ").append(line.optLong("quantity")).append(' ')
                .append(line.optString("unit")).append(" — ")
                .append(UsageCurrencyFormatter.formatMinor(line.optLong("amountMinor"),
                    currency, java.util.Locale.getDefault()));
        }
    }

    private void prepareCloudLlmQuote() {
        final String prompt = cloudLlmPrompt.getText().toString();
        final String currency = cloudLlmCurrency.getText().toString().trim().toUpperCase(java.util.Locale.ROOT);
        final Long parsedCap = UsageCurrencyFormatter.parseMajorToMinor(cloudLlmBudget.getText().toString(), currency);
        if (parsedCap == null) {
            cloudLlmQuoteSummary.setText("上限額を通貨単位で入力してください。丸めが必要な端数は使えません。"); return;
        }
        final long capMinor = parsedCap;
        if (prompt.trim().isEmpty() || prompt.length() > 24_000 || capMinor < 1 || capMinor > 100_000_000L ||
                !currency.matches("[A-Z]{3}")) {
            cloudLlmQuoteSummary.setText("依頼内容、ISO通貨コード、上限額を確認してください。"); return;
        }
        final boolean saveResult = cloudLlmSaveResult.isChecked();
        cloudLlmQuoteSummary.setText("署名済み料金表を照合して見積を作成中…");
        worker.execute(() -> {
            try {
                String response = new ShellConnection(this).prepareCloudLlmQuote(
                    UUID.randomUUID().toString(), prompt, capMinor, currency, saveResult);
                JSONObject root = new JSONObject(response);
                JSONObject execution = root.optJSONObject("execution");
                if (execution == null) throw new IllegalStateException("QUOTE_UNAVAILABLE");
                JSONObject quote = execution.optJSONObject("quote");
                JSONObject ceiling = quote == null ? null : quote.optJSONObject("ceiling");
                if (ceiling == null) throw new IllegalStateException("QUOTE_UNAVAILABLE");
                StringBuilder summary = new StringBuilder();
                summary.append("見積上限: ").append(UsageCurrencyFormatter.formatMinor(
                        ceiling.optLong("maximumChargeMinor", -1), ceiling.optString("currency", "USD"), java.util.Locale.getDefault()))
                    .append("\n価格版: ").append(ceiling.optString("pricingVersion", "不明"))
                    .append("\nモデル: ").append(ceiling.optString("modelId", "不明"))
                    .append("\n入力上限: ").append(ceiling.optLong("inputTokenUpperBound", 0))
                    .append(" 文字量の単位 / 出力上限: ").append(ceiling.optLong("outputTokenLimit", 0))
                    .append(" 文字量の単位\nこの依頼に許可する支出上限: ").append(UsageCurrencyFormatter.formatMinor(
                        quote.optLong("approvedCapMinor", capMinor), currency, java.util.Locale.getDefault()))
                    .append("\n見積の有効期限: ").append(quote.optLong("expiresAt", 0));
                JSONObject rateCard = execution.optJSONObject("rateCard");
                if (rateCard != null) {
                    summary.append("\n単価（各100万トークン（文章を分けて数える単位）当たり）:")
                        .append("\n入力 ").append(UsageCurrencyFormatter.formatRatePerMillionTokens(
                            rateCard.optLong("inputMinorMicrosPerMillionTokens", -1), currency, java.util.Locale.getDefault()))
                        .append(" / 出力 ").append(UsageCurrencyFormatter.formatRatePerMillionTokens(
                            rateCard.optLong("outputMinorMicrosPerMillionTokens", -1), currency, java.util.Locale.getDefault()));
                    if (rateCard.has("cachedInputMinorMicrosPerMillionTokens"))
                        summary.append(" / cache入力 ").append(UsageCurrencyFormatter.formatRatePerMillionTokens(
                            rateCard.optLong("cachedInputMinorMicrosPerMillionTokens", -1), currency, java.util.Locale.getDefault()));
                    if (rateCard.has("cacheWriteMinorMicrosPerMillionTokens"))
                        summary.append(" / cache書込 ").append(UsageCurrencyFormatter.formatRatePerMillionTokens(
                            rateCard.optLong("cacheWriteMinorMicrosPerMillionTokens", -1), currency, java.util.Locale.getDefault()));
                    summary.append("\n出典: ").append(rateCard.optString("sourceUrl", "不明"));
                }
                if (!root.optBoolean("executionAvailable"))
                    summary.append("\n実行状態: provider料金・請求受入前のため実行停止中。依頼本文は提供元へ送信されていません。");
                else
                    summary.append("\n見積を確認しました。実行には別途、上限額を明示して承認してください。");
                final String display = summary.toString();
                final String newQuoteId = execution.optString("id", "");
                final String newApprovalDigest = execution.optString("approvalDigest", "");
                final String newModel = ceiling.optString("modelId", "");
                final int newOutputLimit = ceiling.optInt("outputTokenLimit", 0);
                final boolean canExecute = root.optBoolean("executionAvailable");
                runOnUiThread(() -> {
                    if (!isDestroyed()) {
                        cloudLlmQuoteId = newQuoteId;
                        cloudLlmApprovalDigest = newApprovalDigest;
                        cloudLlmQuotedPrompt = prompt;
                        cloudLlmQuotedModel = newModel;
                        cloudLlmQuotedOutputLimit = newOutputLimit;
                        cloudLlmQuotedCurrency = currency;
                        cloudLlmQuotedCapMinor = capMinor;
                        cloudLlmQuotedSaveResult = saveResult;
                        cloudLlmQuoteSummary.setText(display);
                        cloudLlmExecutionConsent.setChecked(false);
                        cloudLlmExecutionConsent.setVisibility(canExecute ? View.VISIBLE : View.GONE);
                        cloudLlmExecuteButton.setText("支出上限 " + UsageCurrencyFormatter.formatMinor(
                            capMinor, currency, java.util.Locale.getDefault()) + "を承認して実行");
                        cloudLlmExecuteButton.setVisibility(canExecute ? View.VISIBLE : View.GONE);
                        refreshCloudServiceHome();
                    }
                });
            } catch (Exception failure) {
                runOnUiThread(() -> { if (!isDestroyed()) cloudLlmQuoteSummary.setText(
                    "見積を作成できません。ログイン、利用権、署名済み料金表、通信状態を確認してください。実行・請求は行っていません。"); });
            }
        });
    }

    private void executeCloudLlmQuote() {
        String prompt = cloudLlmPrompt.getText().toString();
        String currency = cloudLlmCurrency.getText().toString().trim().toUpperCase(java.util.Locale.ROOT);
        Long parsedCap = UsageCurrencyFormatter.parseMajorToMinor(cloudLlmBudget.getText().toString(), currency);
        if (parsedCap == null) {
            cloudLlmQuoteSummary.setText("上限額を通貨単位で入力し直して見積を作り直してください。"); return;
        }
        long cap = parsedCap;
        if (!cloudLlmExecutionConsent.isChecked()) {
            cloudLlmQuoteSummary.setText("実行前に上限額を確認し、承認欄へチェックしてください。"); return;
        }
        if (cloudLlmQuoteId == null || cloudLlmQuotedPrompt == null || !prompt.equals(cloudLlmQuotedPrompt) ||
                !currency.equals(cloudLlmQuotedCurrency) || cap != cloudLlmQuotedCapMinor ||
                cloudLlmSaveResult.isChecked() != cloudLlmQuotedSaveResult) {
            cloudLlmQuoteSummary.setText("依頼内容または上限が見積後に変わりました。もう一度見積を作成してください。"); return;
        }
        cloudLlmExecuteButton.setEnabled(false);
        cloudLlmQuoteSummary.setText("承認済み上限を予約し、暗号化した依頼をクラウドqueueへ登録しています。");
        worker.execute(() -> {
            try {
                String response = new ShellConnection(this).executeCloudLlmQuote(prompt, cloudLlmQuoteId,
                    cloudLlmApprovalDigest, cloudLlmQuotedModel, cloudLlmQuotedOutputLimit);
                JSONObject result = new JSONObject(response);
                String rendered = "依頼を受け付けました。まだ完了ではありません。仕事の一覧から進み具合を確認してください。";
                runOnUiThread(() -> {
                    if (!isDestroyed()) {
                        cloudTaskDetailStatus.setText(rendered);
                        cloudLlmQuoteSummary.setText("クラウドが依頼を永続受付しました（実行期限は受付票に表示）。端末がオフラインでも期限内は処理を続け、再接続後は同じクラウド作業一覧から進捗・成果を確認できます。提供元利用量と実請求は別途照合が必要です。");
                        cloudLlmExecutionConsent.setChecked(false);
                        cloudLlmExecuteButton.setVisibility(View.GONE);
                        refreshCloudServiceHome();
                    }
                });
            } catch (Exception failure) {
                runOnUiThread(() -> {
                    if (!isDestroyed()) {
                        cloudLlmQuoteSummary.setText("応答を確認できません。二重送信せず、クラウド作業の状態を更新してください。利用量や請求が未確定の可能性があります。");
                        cloudLlmExecuteButton.setEnabled(true);
                        refreshCloudServiceHome();
                    }
                });
            }
        });
    }

    private static String yes(JSONObject object, String key) {
        return object != null && object.optBoolean(key) ? "接続" : "利用権なし";
    }

    private static String llmQueueLabel(String state) {
        return SkyLanguage.executionState(state);
    }

    private void beginDeviceLink() {
        accountLinkStatus.setText("安全なRockstarアカウント連携を開始しています…");
        worker.execute(() -> {
            try {
                JSONObject status = new JSONObject(new ShellConnection(this).beginRockstarDeviceLink());
                runOnUiThread(() -> { if (!isDestroyed()) applyDeviceLinkStatus(status); });
            } catch (Exception failure) {
                runOnUiThread(() -> { if (!isDestroyed()) accountLinkStatus.setText(
                    "連携を開始できません。実行管理サービスとサービス接続設定を確認してください。"); });
            }
        });
    }

    private void openDeviceLinkApproval() {
        String approval = deviceLinkApprovalUri;
        if (approval == null || approval.isEmpty()) return;
        try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(approval))); }
        catch (Exception unavailable) { accountLinkStatus.setText("承認ページを開けません。URLを確認してください。"); }
    }

    private void pollDeviceLink() {
        deviceLinkHandler.removeCallbacks(deviceLinkPoll);
        String flowId = deviceLinkFlowId;
        if (!activityResumed || flowId == null) return;
        long delay = deviceLinkNextPollAt - System.currentTimeMillis();
        if (delay > 0) {
            deviceLinkHandler.postDelayed(deviceLinkPoll, Math.min(delay, 60_000));
            return;
        }
        worker.execute(() -> {
            try {
                JSONObject status = new JSONObject(new ShellConnection(this).pollRockstarDeviceLink(flowId));
                runOnUiThread(() -> { if (!isDestroyed()) applyDeviceLinkStatus(status); });
            } catch (Exception failure) {
                runOnUiThread(() -> { if (!isDestroyed()) accountLinkStatus.setText(
                    "承認状態を確認できません。通信を確認し、連携を再開してください。"); });
            }
        });
    }

    private void applyDeviceLinkStatus(JSONObject status) {
        if (accountLinkStatus == null || status == null) return;
        lastAccountPresentation = status;
        if (lastLocalPresentation != null && homeConnectionStatus != null) updateHome(lastLocalPresentation, status);
        String state = status.optString("state", "blocked");
        if ("linked".equals(state)) {
            deviceLinkFlowId = null; deviceLinkApprovalUri = null;
            deviceLinkHandler.removeCallbacks(deviceLinkPoll);
            accountLinkCode.setVisibility(View.GONE);
            accountLinkApprovalButton.setVisibility(View.GONE);
            accountLinkCheckButton.setVisibility(View.GONE);
            accountLinkStatus.setText("端末にRockstarアカウントのセッションを保存済みです。サーバーでの失効確認は各API利用時に行います。\n有効期限: " +
                android.text.format.DateFormat.format("yyyy-MM-dd", status.optLong("expiresAt")));
            return;
        }
        if ("authorization_pending".equals(state) || "slow_down".equals(state)) {
            deviceLinkFlowId = status.optString("flowId", null);
            deviceLinkApprovalUri = status.optString("verificationUriComplete", null);
            deviceLinkNextPollAt = status.optLong("nextPollAt", System.currentTimeMillis());
            accountLinkCode.setText("承認コード: " + status.optString("userCode", ""));
            accountLinkCode.setVisibility(View.VISIBLE);
            accountLinkApprovalButton.setVisibility(View.VISIBLE);
            accountLinkCheckButton.setVisibility(View.VISIBLE);
            accountLinkStatus.setText("ブラウザーでこの端末名を確認して承認してください。承認後は自動で接続を確認します。");
            if (activityResumed) deviceLinkHandler.post(deviceLinkPoll);
            return;
        }
        deviceLinkFlowId = null; deviceLinkApprovalUri = null;
        deviceLinkHandler.removeCallbacks(deviceLinkPoll);
        accountLinkCode.setVisibility(View.GONE);
        accountLinkApprovalButton.setVisibility(View.GONE);
        accountLinkCheckButton.setVisibility(View.GONE);
        if ("not_configured".equals(state))
            accountLinkStatus.setText("Rockstarサービス接続先が未設定です。開発時はGradleのrockstarServiceOriginを指定します。");
        else if ("denied".equals(state)) accountLinkStatus.setText("連携は承認されませんでした。必要ならもう一度開始してください。");
        else if ("expired".equals(state)) accountLinkStatus.setText("承認コードの期限が切れました。もう一度開始してください。");
        else if ("not_linked".equals(state)) {
            clearCloudAccountPresentation();
            accountLinkStatus.setText("Rockstarアカウント未連携です。もう一度連携を開始してください。");
        }
        else accountLinkStatus.setText("連携状態を確認できません。接続を確認し、もう一度状態を読み直してください。");
    }

    private void clearCloudAccountPresentation() {
        entitlementClaimPanel.setVisibility(View.GONE);
        entitlementClaimPackageInput.setText("");
        entitlementClaimStatus.setText("");
        cloudTaskActions.removeAllViews();
        cloudTaskDetailActions.removeAllViews();
        cloudTaskDetailStatus.setText("アカウント連携後に同じ作業の状態を再確認してください。");
        cloudA2aAgentList.removeAllViews();
        cloudA2aVerifiedQuote = null;
        cloudA2aQuotedPrompt = null; cloudA2aQuotedCurrency = null; cloudA2aQuotedAgentId = null;
        cloudA2aCurrentDraft = null;
        cloudA2aWalletApprovalId = null; cloudA2aHeldDelegationId = null;
        renderCloudA2AParentJobs(null);
        for (Button action : new Button[] {cloudA2aWalletApprovalButton, cloudA2aWalletReserveButton,
                cloudA2aWalletReleaseButton, cloudA2aBrokerProofButton, cloudA2aFinalApprovalButton,
                cloudA2aExecutionRecoveryButton}) action.setVisibility(View.GONE);
        cloudA2aQuoteDisclosureConsent.setChecked(false);
        cloudA2aPaidExecutionConsent.setChecked(false);
        cloudA2aExecutionConsent.setChecked(false);
        cloudA2aQuoteStatus.setText("アカウント連携後に見積・作業状態を再確認してください。保存済みの予約・作業は継続して照合できます。");
        cloudLlmQuoteId = null; cloudLlmApprovalDigest = null; cloudLlmQuotedPrompt = null;
        cloudLlmQuotedModel = null; cloudLlmQuotedCurrency = null;
        cloudLlmExecuteButton.setVisibility(View.GONE);
        cloudLlmExecutionConsent.setChecked(false);
        cloudLlmQuoteSummary.setText("アカウント連携後に見積を確認してください。");
        // Keep the durable same-ID recovery keys and Broker Wallet holds: unlinking is not cancellation.
    }

    private void applyDeviceCapabilities(JSONObject capabilities) {
        if (deviceCapabilityStatus == null) return;
        long now = SystemClock.elapsedRealtime();
        long observedAt = capabilities == null ? -1 : capabilities.optLong("observedAtElapsedMs", -1);
        long expiresAt = capabilities == null ? -1 : capabilities.optLong("expiresAtElapsedMs", -1);
        JSONObject profile = capabilities == null ? null : capabilities.optJSONObject("deviceProfile");
        JSONObject localInference = profile == null ? null : profile.optJSONObject("localInferenceObservation");
        if (capabilities == null || capabilities.optInt("protocolVersion", -1) != 3 ||
            !"local_observation".equals(capabilities.optString("scope")) ||
            profile == null || profile.optInt("version", -1) != 2 ||
            !"android_public_api".equals(profile.optString("source")) ||
            !"existing_os_client".equals(profile.optString("deliveryMode")) ||
            !oneOf(capabilities.optString("managedSubscriptionManagement"), "eligible", "not_eligible", "unsupported", "unknown") ||
            !oneOf(capabilities.optString("automaticProfileEnablement"), "eligible", "not_eligible", "unsupported", "unknown") ||
            !oneOf(capabilities.optString("organizationOwnedDevice"), "true", "false", "unknown") ||
            !validLocalInferenceObservation(localInference) ||
            !CapabilitySnapshotFreshness.isFresh(now, observedAt, expiresAt)) {
            clearDeviceCapabilityExpiry();
            deviceCapabilityStatus.setText("端末能力: 実行管理サービスから新しい情報を取得できません。\n"
                + "eSIMプロファイル・プラン適合: 未確認。\nRockstarOS全体の端末適合: 未評価。");
            return;
        }
        String feature;
        switch (capabilities.optString("eUiccFeature")) {
            case "supported": feature = "AndroidがeSIM対応を報告"; break;
            case "unsupported": feature = "AndroidがeSIM非対応を報告"; break;
            default: feature = "eSIM対応を確認できません";
        }
        String management;
        switch (capabilities.optString("eUiccManagement")) {
            case "enabled": management = "eSIM管理は現在有効"; break;
            case "disabled": management = "eSIM対応端末ですが現在の管理は無効"; break;
            case "not_supported": management = "eSIM管理は非対応"; break;
            default: management = "eSIM管理状態は不明";
        }
        boolean mep = "supported".equals(capabilities.optString("multipleEnabledProfiles"));
        String multipleProfiles = mep ? "複数設定同時有効: Androidが対応を報告"
            : "複数設定同時有効: 未確認または非対応";
        String managedEsim = "eligible".equals(capabilities.optString("managedSubscriptionManagement"))
            ? "Android 15管理eSIM: この実行管理サービスは管理者登録済み"
            : "Android 15管理eSIM: この実行管理サービスの管理権限は未確認または対象外";
        String automaticEsim = "eligible".equals(capabilities.optString("automaticProfileEnablement"))
            ? "eSIM自動有効化API: 組織所有の管理端末条件を満たす（設定/plan適合は未確認）"
            : "eSIM自動有効化API: 条件未確認または対象外（OS確認が必要な場合があります）";
        JSONObject identity = profile.optJSONObject("reportedIdentity");
        JSONObject resources = profile.optJSONObject("resources");
        String model = identity == null ? "" : identity.optString("model", "");
        if (model.length() > 96) model = model.substring(0, 96);
        long totalMemory = resources == null ? -1 : resources.optLong("totalMemoryBytes", -1);
        long freeMemory = resources == null ? -1 : resources.optLong("availableMemoryBytes", -1);
        long freeStorage = resources == null ? -1 : resources.optLong("availableAppStorageBytes", -1);
        JSONObject hardwareFeatures = profile.optJSONObject("hardwareFeatures");
        String hardware = hardwareFeatures == null ? "未取得" : observedFeatures(hardwareFeatures);
        String memory = totalMemory > 0 && freeMemory >= 0 && freeMemory <= totalMemory
            ? formatGiB(freeMemory) + " / " + formatGiB(totalMemory) : "未取得";
        String storage = freeStorage >= 0 ? formatGiB(freeStorage) : "未取得";
        String localAi = localInferenceSummary(localInference);
        int apiLevel = profile.optInt("apiLevel", 0);
        deviceCapabilityStatus.setText("端末: " + (model.isEmpty() ? "機種名未取得" : model)
            + " / Android API " + (apiLevel > 0 ? apiLevel : "未取得") + "（OS申告値）"
            + "\nRAM空き/合計: " + memory + " / アプリ領域空き: " + storage
            + "\n観測feature: " + hardware
            + "\n端末内si: " + localAi
            + "\n提供形態: 既存Android上のclient。native OS適合は未評価。"
            + "\n" + feature + "\n" + management + "\n" + multipleProfiles
            + "\n" + managedEsim + "\n" + automaticEsim
            + "\neSIMプロファイル・通信プラン適合: 未確認（回線識別子は読み取りません）。"
            + "\n端末内siとRockstarOS全体の適合: 未評価。"
            + "表示・ハードウェアfeatureはAndroid公開API/OSの申告で、機種受入や実機認証ではありません。");
        clearDeviceCapabilityExpiry();
        deviceCapabilityExpiresAt = expiresAt;
        deviceCapabilityExpiry = () -> {
            if (!isDestroyed() && SystemClock.elapsedRealtime() >= deviceCapabilityExpiresAt) {
                deviceCapabilityStatus.setText("端末能力の確認期限が切れました。再確認してください。\n"
                    + "eSIMプロファイル・プラン適合: 未確認。\nRockstarOS全体の端末適合: 未評価。");
                deviceCapabilityExpiry = null;
                deviceCapabilityExpiresAt = -1;
            }
        };
        mainHandler.postDelayed(deviceCapabilityExpiry, expiresAt - now);
    }

    private static String formatGiB(long bytes) {
        return String.format(java.util.Locale.ROOT, "%.1f GiB", bytes / (1024.0 * 1024.0 * 1024.0));
    }

    private static boolean oneOf(String value, String... allowed) {
        for (String candidate : allowed) if (candidate.equals(value)) return true;
        return false;
    }

    private static String observedFeatures(JSONObject features) {
        StringBuilder summary = new StringBuilder();
        String[][] labels = {
            {"input.touchscreen", "touch"}, {"input.hardware_keyboard", "keyboard"},
            {"audio.microphone", "mic"}, {"camera.any", "camera"},
            {"connectivity.wifi", "Wi-Fi"}, {"connectivity.cellular", "cellular"}
        };
        for (String[] label : labels) {
            if (summary.length() > 0) summary.append(" / ");
            summary.append(label[1]).append(":").append(features.optString(label[0], "unknown"));
        }
        return summary.toString();
    }

    private static boolean validLocalInferenceObservation(JSONObject observation) {
        if (observation == null || !"not_reported".equals(observation.optString("modelProfileIdentity"))) return false;
        String trust = observation.optString("trustBasis");
        String state = observation.optString("state");
        if ("unavailable".equals(trust)) return "unknown".equals(state)
            && observation.isNull("modelLoaded") && observation.isNull("runtime")
            && observation.optInt("apiVersion", -1) == 0;
        if (!"approved_package_signature_and_binder_api".equals(trust)
                || !"llama.rn".equals(observation.optString("runtime"))
                || observation.optInt("apiVersion", -1) != LOCAL_AI_STATUS_API_VERSION
                || !(observation.opt("modelLoaded") instanceof Boolean)) return false;
        return ("ready".equals(state) && observation.optBoolean("modelLoaded"))
            || ("no_model".equals(state) && !observation.optBoolean("modelLoaded"))
            || "loading".equals(state) || "busy".equals(state) || "error".equals(state);
    }

    private static String localInferenceSummary(JSONObject observation) {
        if (!validLocalInferenceObservation(observation)) return "未確認";
        if ("unavailable".equals(observation.optString("trustBasis"))) return "実行アプリ未接続";
        switch (observation.optString("state")) {
            case "ready": return "署名確認済み実行アプリがモデルを読込済み（設定適合は未評価）";
            case "no_model": return "実行アプリ接続済み、モデル未読込";
            case "loading": return "モデル読込中";
            case "busy": return "実行アプリ実行中";
            case "error": return "文章を作るアプリで問題が起きました。接続とモデルを確認してください。";
            default: return "未確認";
        }
    }

    private void clearDeviceCapabilityExpiry() {
        if (deviceCapabilityExpiry != null) mainHandler.removeCallbacks(deviceCapabilityExpiry);
        deviceCapabilityExpiry = null;
        deviceCapabilityExpiresAt = -1;
    }

    private void beginRecoverySetup() {
        message.setText("端末内で復元用24単語を生成しています…");
        worker.execute(() -> {
            try {
                JSONObject response = new JSONObject(new ShellConnection(this).beginRecoverySetup());
                if (!"confirmation_required".equals(response.optString("status"))) {
                    throw new IllegalStateException(response.optString("code"));
                }
                String token = response.getString("setupToken");
                String phrase = response.getString("phrase");
                JSONArray numbers = response.getJSONArray("confirmWordNumbers");
                runOnUiThread(() -> {
                    if (isDestroyed()) return;
                    recoverySetupToken = token;
                    recoveryPhraseView.setText("この24単語を紙など別々の2か所へ保存してください。予算管理には入力しないでください。\n\n" + phrase);
                    recoveryChallenge.removeAllViews(); recoveryConfirmationInputs.clear();
                    for (int index = 0; index < numbers.length(); index++) {
                        int number = numbers.optInt(index);
                        EditText input = new EditText(this);
                        input.setHint(number + "番目の単語"); input.setSingleLine(true);
                        recoveryChallenge.addView(input); recoveryConfirmationInputs.add(input);
                    }
                    message.setText("保存後、指定された4単語を入力して有効化してください。");
                });
            } catch (Exception failure) {
                runOnUiThread(() -> message.setText("復元用24単語を準備できませんでした。端末ロックと実行管理サービスを確認してください。"));
            }
        });
    }

    private void confirmRecoverySetup() {
        String token = recoverySetupToken;
        JSONArray words = new JSONArray();
        for (EditText input : recoveryConfirmationInputs) words.put(input.getText().toString());
        if (token == null || words.length() != 4) {
            message.setText("先に24単語を準備してください。"); return;
        }
        worker.execute(() -> {
            try {
                JSONObject response = new JSONObject(new ShellConnection(this)
                    .confirmRecoverySetup(token, words.toString()));
                runOnUiThread(() -> {
                    if (isDestroyed()) return;
                    if ("configured".equals(response.optString("status"))) {
                        recoverySetupToken = null; recoveryPhraseView.setText("");
                        recoveryChallenge.removeAllViews(); recoveryConfirmationInputs.clear();
                        recoveryStatus.setText("復元用24単語: 設定済み");
                        message.setText("復元設定を有効化しました。次に暗号化バックアップを書き出してください。");
                    } else message.setText("指定された単語が一致しません。表示された番号を確認してください。");
                });
            } catch (Exception failure) {
                runOnUiThread(() -> message.setText("復元設定を有効化できませんでした。"));
            }
        });
    }

    private void chooseBackupDestination() {
        Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType("application/octet-stream")
            .putExtra(Intent.EXTRA_TITLE, "rockstaros-backup-" + System.currentTimeMillis() + ".arb");
        startActivityForResult(intent, CREATE_BACKUP_DOCUMENT);
    }

    private void chooseBackupSource() {
        String phrase = recoveryPhraseInput.getText().toString().trim();
        if (phrase.split("\\s+").length != 24) {
            message.setText("復元用24単語をすべて入力してください。"); return;
        }
        restorePhraseForPicker = phrase;
        recoveryPhraseInput.setText("");
        Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE).setType("application/octet-stream");
        startActivityForResult(intent, OPEN_BACKUP_DOCUMENT);
    }

    @Override protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == OPEN_MODEL_DOCUMENT) {
            String profileId = modelImportProfileId; modelImportProfileId = null;
            if (resultCode != RESULT_OK || data == null || data.getData() == null || profileId == null) return;
            Uri selected = data.getData();
            runModelImport(profileId, selected);
            return;
        }
        if (requestCode == REQUEST_HOME_ROLE) {
            android.app.role.RoleManager roles = getSystemService(android.app.role.RoleManager.class);
            boolean held = roles != null && roles.isRoleHeld(android.app.role.RoleManager.ROLE_HOME);
            homeRoleStatus.setText(held ? "RockstarOSをホームに選択しました。Androidのホーム設定で変更できます。"
                : "ホームは変更していません。必要なときにAndroidの選択画面から選べます。");
            return;
        }
        if (requestCode == CREATE_ARTIFACT_DOCUMENT) {
            // The resume refresh must not replace the outcome from this user-initiated export.
            artifactPickerReturned = true;
            String workId = artifactExportWorkId; artifactExportWorkId = null;
            boolean originalFormat = artifactExportRaw; artifactExportRaw = false;
            if (resultCode != RESULT_OK || data == null || data.getData() == null || workId == null) return;
            Uri destination = data.getData();
            worker.execute(() -> {
                try {
                    String original = new ShellConnection(this).result(workId);
                    byte[] artifact = (originalFormat ? original : SkyResultText.export(original)).getBytes(java.nio.charset.StandardCharsets.UTF_8);
                    try (ParcelFileDescriptor output = getContentResolver().openFileDescriptor(destination, "wt")) {
                        if (output == null) throw new java.io.IOException("DESTINATION_UNAVAILABLE");
                        try (java.io.FileOutputStream stream = new ParcelFileDescriptor.AutoCloseOutputStream(output)) {
                            stream.write(artifact); stream.flush(); stream.getFD().sync();
                        }
                    }
                    runOnUiThread(() -> { if (!isDestroyed()) message.setText("確認した保存先へ成果を書き出しました。"); });
                } catch (Exception unavailable) {
                    runOnUiThread(() -> { if (!isDestroyed()) message.setText("書込みを確認できません。元の成果は保存されています。保存先を確認してください。"); });
                }
            });
            return;
        }
        if (resultCode != RESULT_OK || data == null || data.getData() == null) {
            if (requestCode == OPEN_BACKUP_DOCUMENT) restorePhraseForPicker = null;
            return;
        }
        Uri uri = data.getData();
        if (requestCode == CREATE_BACKUP_DOCUMENT) {
            worker.execute(() -> {
                try (ParcelFileDescriptor descriptor = getContentResolver().openFileDescriptor(uri, "w")) {
                    JSONObject response = new JSONObject(new ShellConnection(this).createRecoverableBackup(
                        UUID.randomUUID().toString(), descriptor));
                    String text = "exported".equals(response.optString("status"))
                        ? "バックアップを書き出しました。SHA-256: " + response.optString("sha256")
                        : "バックアップを書き出せませんでした。復元設定を先に完了してください。";
                    runOnUiThread(() -> message.setText(text));
                } catch (Exception failure) {
                    runOnUiThread(() -> message.setText("バックアップを書き出せませんでした。"));
                }
            });
        } else if (requestCode == OPEN_BACKUP_DOCUMENT) {
            String phrase = restorePhraseForPicker; restorePhraseForPicker = null;
            worker.execute(() -> {
                try (ParcelFileDescriptor descriptor = getContentResolver().openFileDescriptor(uri, "r")) {
                    JSONObject response = new JSONObject(new ShellConnection(this)
                        .restoreRecoverableBackup(descriptor, phrase));
                    runOnUiThread(() -> {
                        recoveryPhraseInput.setText("");
                        message.setText("restored".equals(response.optString("status"))
                            ? "復元しました。安全のため自動実行は停止中です。内容を確認してから再開してください。"
                            : "復元できませんでした。24単語、所有者、ファイル、空の復元先を確認してください。");
                    });
                } catch (Exception failure) {
                    runOnUiThread(() -> message.setText("復元できませんでした。"));
                }
            });
        }
    }

    private void checkLocalAi() {
        worker.execute(() -> {
            String status;
            try {
                String state = new ShellConnection(this).localAiStatus();
                status = "ready".equals(state) ? "端末内モデルは読込済みです。実行時に選択した設定を照合します。"
                    : "no_model".equals(state) ? "端末内サービスは接続済みですが、モデルは未読込です。siなしのツール処理は使えます。"
                    : "端末内siは準備中または利用できません。少し待って再確認してください。";
            }
            catch (Exception error) { status = "ローカルsi: 未接続（アプリ、モデル、署名、APIを確認）"; }
            String result = status;
            runOnUiThread(() -> { if (!isDestroyed()) { message.setText(result); localAiStatus.setText(result); } });
        });
    }

    private void refreshLocalModels() {
        worker.execute(() -> {
            try {
                JSONObject catalog = new JSONObject(new ShellConnection(this).localModelCatalog());
                runOnUiThread(() -> {
                    if (isDestroyed() || modelImportBusy) return;
                    localModels.removeAllViews();
                    JSONArray models = catalog.optJSONArray("models");
                    if (models == null || models.length() == 0) {
                        localModelMessage.setText("この配布版に導入可能なモデルはありません。署名済み配布設定が必要です。");
                        return;
                    }
                    for (int i = 0; i < models.length(); i++) {
                        JSONObject model = models.optJSONObject(i); if (model == null) continue;
                        String profileId = model.optString("profileId");
                        label(localModels, model.optString("name") + " / " + model.optString("licenseId")
                            + " / " + (model.optLong("bytes") / (1024 * 1024)) + " MiB", 16);
                        label(localModels, model.optString("trustLabel"), 12);
                        label(localModels, "取得元: " + model.optString("source"), 12).setTextIsSelectable(true);
                        button(localModels, "Wi-Fiで取得・導入", () -> preparePublicModelInstall(model.optString("profileId")));
                        button(localModels, "GGUFを選んで導入・読込み", () -> confirmModelImport(model, false));
                        if (model.optBoolean("activeProfile")) {
                            label(localModels, "設定済み。実行時には読込み状態とモデルの一致を再確認します。", 13);
                            button(localModels, "保存済みモデルを再読込み", () -> confirmModelImport(model, true));
                        }
                    }
                    localModelMessage.setText("モデル導入と仕事の実行承認は別です。起動時の自動読込みは行いません。");
                });
            } catch (Exception failure) {
                runOnUiThread(() -> { if (!isDestroyed()) localModelMessage.setText("モデル情報を確認できません。Shellと実行管理サービスの版・署名を確認してください。"); });
            }
        });
    }

    private void confirmModelImport(JSONObject model, boolean cached) {
        if (modelImportBusy || modelImportProfileId != null) return;
        String profileId = model.optString("profileId");
        new AlertDialog.Builder(this).setTitle(cached ? "端末内モデルを再読込み" : "端末内モデルの導入")
            .setMessage(model.optString("name") + "\n" + model.optString("licenseId") + "\n"
                + model.optString("licenseUrl") + "\n約" + (model.optLong("bytes") / (1024 * 1024)) + " MiB\n"
                + "ハッシュ: " + model.optString("sha256") + "\n"
                + "内容を確認して利用条件に同意すると、検証・コピー・読込みを開始します。画面を閉じても処理は継続する場合があります。仕事の実行やクラウド送信はしません。")
            .setNegativeButton("戻る", null).setPositiveButton("同意して進む", (dialog, which) -> {
                if (cached) { runModelImport(profileId, null); return; }
                modelImportProfileId = profileId;
                try { startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*")
                    .addCategory(Intent.CATEGORY_OPENABLE), OPEN_MODEL_DOCUMENT); }
                catch (Exception unavailable) { modelImportProfileId = null; localModelMessage.setText("ファイル選択を開けませんでした。"); }
            }).show();
    }

    private void runModelImport(String profileId, Uri uri) {
        if (modelImportBusy) return;
        modelImportBusy = true;
        localModelMessage.setText("モデルの署名・容量・ハッシュを検証し、端末内へ読み込んでいます…");
        worker.execute(() -> {
            String result;
            try (ParcelFileDescriptor descriptor = uri == null ? null : getContentResolver().openFileDescriptor(uri, "r")) {
                ShellConnection connection = new ShellConnection(this);
                if (uri != null && descriptor == null) throw new java.io.IOException("MODEL_FILE_REQUIRED");
                JSONObject response = new JSONObject(uri == null ? connection.reloadLocalModel(profileId, true)
                    : connection.importLocalModel(profileId, descriptor, true));
                result = "ready".equals(response.optString("status"))
                    ? "端末内モデルを読み込みました。ホームで「端末内si」を選び、依頼を準備できます。"
                    : "導入できませんでした。対応するモデルファイル・空き容量・端末のロック状態を確認してください。保存済みの仕事は残っています。";
            } catch (Exception failure) {
                result = "導入結果を確認できません。モデル状態を確認し、同じモデルを明示して再読込みしてください。保存済みの仕事は残っています。";
            }
            String text = result;
            runOnUiThread(() -> {
                modelImportBusy = false;
                if (!isDestroyed()) { localModelMessage.setText(text); checkLocalAi(); }
            });
        });
    }

    private void submitZema() {
        final String prompt = zemaPrompt.getText().toString();
        final String selectionToken = skySelectionToken;
        final boolean allowed = zemaConsent.isChecked();
        if (prompt.trim().isEmpty()) { message.setText("Zemaへの依頼を入力してください。"); return; }
        if (!allowed) { message.setText("端末内での処理と保存への同意を確認してください。"); return; }
        final String modelDigest = preparedModelDigest;
        if (modelDigest == null || !prompt.equals(preparedModelPrompt)) {
            message.setText("使うモデルを確認しています。モデル名が表示された後に同意して開始してください。"); return;
        }
        final LocalSubmission.Attempt attempt = beginSubmission(zemaSubmission, zemaSubmitButton,
            LocalSubmission.fingerprint("zema", selectionToken == null ? "local-draft" : selectionToken, prompt, "[]", modelDigest, Boolean.toString(allowed)));
        if (attempt == null) return;
        message.setText("JenniferがこのPixelで計画しています。まだツールは実行していません…");
        zemaStopButton.setVisibility(View.VISIBLE);
        worker.execute(() -> {
            try {
                JSONObject response = new JSONObject(new ShellConnection(this).submitZemaSelected(
                    attempt.requestId, selectionToken, prompt, "[]", modelDigest, allowed));
                String status = response.getString("status");
                String workId = response.isNull("workId") ? null : response.getString("workId");
                String code = response.isNull("code") ? null : response.getString("code");
                boolean queued = "queued".equals(status) && validLocalWorkId(workId);
                boolean known = queued || ("blocked".equals(status) && LocalSubmission.knownZemaRefusal(attempt, code));
                runOnUiThread(() -> {
                    if (isDestroyed() || !finishSubmission(zemaSubmission, attempt, known, zemaSubmitButton, zemaRecoveryButton)) return;
                    if (queued) {
                        workComposer.setVisibility(View.GONE); focusedWorkId = workId; renderedWorkState = null;
                        message.setText("依頼を受け付けました。仕事で進み具合を確認できます。"); scrollPageTop(2);
                        perform(connection -> null);
                    } else message.setText(known ? zemaBlockedMessage(code) : uncertainSubmissionMessage());
                });
            } catch (Exception error) {
                runOnUiThread(() -> {
                    if (!isDestroyed() && finishSubmission(zemaSubmission, attempt, false, zemaSubmitButton, zemaRecoveryButton))
                        message.setText(uncertainSubmissionMessage());
                });
            }
        });
    }

    private void submitArticle() {
        try {
            JSONObject input = new JSONObject(); input.put("markdown", markdown.getText().toString()); input.put("summary", summary.getText().toString());
            input.put("afterChars", Integer.parseInt(cutoff.getText().toString())); input.put("price", Integer.parseInt(price.getText().toString()));
            input.put("paidContents", paid.getText().toString()); input.put("noteUrl", url.getText().toString());
            final String payload = input.toString();
            final boolean allowed = consent.isChecked(), isSample = sample.isChecked();
            if (!allowed) { message.setText("原稿と成果物を端末に保存する同意を確認してください。"); return; }
            final LocalSubmission.Attempt attempt = beginSubmission(articleSubmission, articleSubmitButton,
                LocalSubmission.fingerprint("article", payload, Boolean.toString(isSample), Boolean.toString(allowed)));
            if (attempt == null) return;
            message.setText("仕事を保存しています…");
            worker.execute(() -> {
                try {
                    String workId = new ShellConnection(this).submit(attempt.requestId, payload, isSample, allowed);
                    if (!validLocalWorkId(workId)) throw new IllegalStateException("INVALID_WORK_RESPONSE");
                    runOnUiThread(() -> {
                        if (isDestroyed() || !finishSubmission(articleSubmission, attempt, true, articleSubmitButton, articleRecoveryButton)) return;
                        message.setText("依頼を保存しました。進み具合を仕事で確認できます。"); focusedWorkId = workId; renderedWorkState = null;
                        perform(connection -> null);
                    });
                } catch (Exception failure) {
                    // Binder and scheduling can fail after Engine.submit committed, even with an
                    // IllegalArgumentException. An exception alone never proves that nothing saved.
                    runOnUiThread(() -> {
                        if (!isDestroyed() && finishSubmission(articleSubmission, attempt, false, articleSubmitButton, articleRecoveryButton))
                            message.setText(uncertainSubmissionMessage());
                    });
                }
            });
        } catch (Exception invalid) {
            message.setText("入力を確認してください。文字数・価格は整数、全項目の入力が必要です。");
        }
    }

    private LocalSubmission localSubmission(String name) {
        android.content.SharedPreferences preferences = getSharedPreferences(name, MODE_PRIVATE);
        return new LocalSubmission(new DurableSubmissionStore(getApplicationInfo().dataDir + "/" + name, new LocalSubmission.Store() {
            public String read() { return preferences.getString("pending", null); }
            public void write(String pending) throws java.io.IOException {
                android.content.SharedPreferences.Editor edit = preferences.edit();
                if (pending == null) edit.remove("pending"); else edit.putString("pending", pending);
                if (!edit.commit()) throw new java.io.IOException("SUBMISSION_RECOVERY_WRITE_FAILED");
            }
        }));
    }

    private String localSubmissionOwner() {
        android.os.UserManager users = getSystemService(android.os.UserManager.class);
        if (users == null) throw new SecurityException("SUBMISSION_OWNER_UNAVAILABLE");
        long serial = users.getSerialNumberForUser(android.os.Process.myUserHandle());
        if (serial < 0) throw new SecurityException("SUBMISSION_OWNER_UNAVAILABLE");
        return "android-user:" + serial;
    }

    private LocalSubmission.Attempt beginSubmission(LocalSubmission guard, Button button, String binding) {
        try {
            LocalSubmission.Attempt attempt = guard.begin(localSubmissionOwner(), binding);
            if (attempt != null) button.setEnabled(false);
            return attempt;
        } catch (IllegalStateException changedInput) {
            message.setText("前回の結果が未確認です。同じ入力とツールで照合するか、「未確認の依頼を履歴で確認」から照合を終了してください。");
        } catch (Exception unavailable) {
            message.setText("本人または依頼の照合情報を保存できないため、送信していません。再起動後に確認してください。");
        }
        return null;
    }

    private boolean finishSubmission(LocalSubmission guard, LocalSubmission.Attempt attempt, boolean known,
            Button submit, Button recovery) {
        try {
            return guard.finish(attempt, localSubmissionOwner(), known);
        } catch (Exception unavailable) {
            // A local cleanup failure cannot undo an acknowledged Broker result.
            // The store adapter retains its identity and blocks unsafe retries.
            if (known && unavailable instanceof java.io.IOException) return true;
            message.setText(uncertainSubmissionMessage());
            return false;
        } finally {
            submit.setEnabled(!guard.inFlight() && (guard != zemaSubmission || preparedModelDigest != null));
            if (guard == zemaSubmission) zemaStopButton.setVisibility(guard.inFlight() ? View.VISIBLE : View.GONE);
            updateSubmissionRecovery(guard, recovery);
        }
    }

    private void updateSubmissionRecovery(LocalSubmission guard, Button recovery) {
        try { recovery.setVisibility(guard.pending(localSubmissionOwner()) == null ? View.GONE : View.VISIBLE); }
        catch (Exception unavailable) { recovery.setVisibility(View.VISIBLE); }
    }

    private void reviewPendingSubmission(LocalSubmission guard, Button recovery) {
        final LocalSubmission.Attempt pending;
        try { pending = guard.pending(localSubmissionOwner()); }
        catch (Exception unavailable) { message.setText("現在の本人に結び付いた照合情報を確認できません。自動で削除・再送はしません。"); return; }
        if (pending == null) { updateSubmissionRecovery(guard, recovery); return; }
        worker.execute(() -> {
            try {
                JSONArray history = new JSONObject(new ShellConnection(this).snapshot()).getJSONArray("works");
                runOnUiThread(() -> {
                    if (isDestroyed()) return;
                    try {
                        if (!pending.owner.equals(localSubmissionOwner())) return;
                        render(history);
                        new AlertDialog.Builder(this).setTitle("未確認の依頼の照合を終了しますか？")
                            .setMessage("保存履歴を更新しました。依頼ID: " + pending.requestId +
                                "\n\n終了しても実行管理サービスの処理中・保存済みの仕事は取消されません。端末内の照合情報だけを削除します。次の送信は新しい依頼になり、同じ内容なら仕事が重複する可能性があります。履歴を確認してから選んでください。")
                            .setNegativeButton("照合を続ける", null)
                            .setPositiveButton("照合を終了し、新しい依頼へ", (dialog, which) -> {
                                try {
                                    if (guard.retire(localSubmissionOwner(), pending.requestId))
                                        message.setText("照合情報だけを終了しました。保存済みの仕事は残ります。次の送信は新しい依頼です。");
                                    else message.setText("送信中または照合情報が変わったため、終了していません。");
                                } catch (Exception unavailable) { message.setText("照合情報は維持しています。本人と保存状態を再確認してください。"); }
                                updateSubmissionRecovery(guard, recovery);
                            }).show();
                    } catch (Exception unavailable) { message.setText("現在の本人を確認できません。照合情報は維持しています。"); }
                });
            } catch (Exception unavailable) {
                runOnUiThread(() -> { if (!isDestroyed()) message.setText("保存履歴を取得できません。照合情報を維持しました。接続復旧後に再確認してください。"); });
            }
        });
    }

    private static boolean validLocalWorkId(String id) {
        return id != null && id.matches("[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}");
    }
    private static String uncertainSubmissionMessage() {
        return "保存結果を確認できません。同じ入力とツールで再試行すると同じ依頼IDで照合します。入力を変更する前に、未確認の依頼を履歴で確認してください。";
    }

    private static String zemaBlockedMessage(String code) {
        if ("MODEL_SELECTION_REQUIRED".equals(code) || "MODEL_SELECTION_CHANGED".equals(code)) return "開始していません。使うモデルをもう一度確認し、同意して実行してください。";
        if ("MODEL_SELECTION_SETUP_REQUIRED".equals(code)) return "開始していません。Skyで選んだモデルを導入してください。";
        if ("MODEL_PROFILE_SWITCH_HAS_PINNED_WORK".equals(code)) return "開始していません。進行中の仕事や計画の保持が解除されてからモデルを切り替えられます。";
        if ("LOCAL_EXECUTION_PAUSED".equals(code)) return "停止しました。この計画からツールを開始していません。再開後に新しく依頼してください。";
        if ("DENIED".equals(code)) return "開始していません。保存への同意を確認してください。";
        if ("SKY_SELECTION_REQUIRED".equals(code)) return "開始していません。Skyのツール選択を更新してください。";
        if ("INVALID_PLAN".equals(code)) return "開始していません。端末内siの計画が安全確認を通りませんでした。";
        if ("LOCAL_AI_NOT_READY".equals(code)) return "開始していません。署名確認済み実行アプリに利用可能なモデルを読み込んでください。";
        if ("MODEL_PROFILE_NOT_ACTIVE".equals(code)) return "開始していません。このモデルの検証済み配布設定が有効になっていません。";
        if ("MODEL_PROFILE_RUNTIME_MISMATCH".equals(code)) return "開始していません。モデル設定と端末内実行アプリの版または署名が一致しません。";
        return "開始していません。Local siのアプリ、モデル、署名、APIを確認してください。";
    }

    private void applySkySelection(JSONObject selection) {
        if ("selected".equals(selection.optString("status"))
                && ARTICLE_TOOL.equals(selection.optString("toolId"))) {
            skySelectionToken = selection.optString("selectionToken", null);
            skyStatus.setText("選択済み: 出典を整理して、無料の紹介記事を作ります。");
        } else {
            skySelectionToken = null;
            skyStatus.setText("未選択です。使用するツールを選んでください。");
        }
    }

    private void applyRecoveryStatus(JSONObject status) {
        if (status.optBoolean("configured")) {
            recoveryStatus.setText("復元用24単語: 設定済み · 形式 " + status.optString("format")
                + (status.optBoolean("recoverySecretHardwareBacked") ? " · hardware-backed" : " · hardware確認待ち"));
        } else recoveryStatus.setText("復元用24単語: 未設定");
    }

    private void scrollPageTop(int page) {
        View parent = (View) pageContent[page].getParent();
        if (parent instanceof ScrollView) parent.post(() -> ((ScrollView) parent).smoothScrollTo(0, 0));
    }

    private void navigateBack() {
        if (selectedPage == 2 && focusedWorkId != null) {
            focusedWorkId = null; renderedWorkState = null; render(latestWorks); scrollPageTop(2);
        } else selectPage(0);
    }

    private void openWork(String id) {
        if (!WorkPresentation.validId(id)) return;
        focusedWorkId = id; renderedWorkState = null; workComposer.setVisibility(View.GONE);
        selectPage(2); render(latestWorks); scrollPageTop(2);
        getSystemService(android.app.NotificationManager.class).cancel(id, 1);
    }

    private void openNotificationIntent(Intent intent) {
        if (intent == null || !Intent.ACTION_VIEW.equals(intent.getAction())) return;
        String id = intent.getStringExtra(WorkNotifications.EXTRA_WORK_ID);
        if (WorkPresentation.validId(id)) { openWork(id); perform(connection -> null); }
        // Navigation is the only effect. Unknown or external IDs never call submit/approve/retry.
    }

    private void updateNotificationStatus() {
        if (notificationStatus == null) return;
        notificationStatus.setText(WorkNotifications.enabled(this)
            ? "通知はオンです。確認待ち・対応が必要な仕事をお知らせします。原稿は通知に表示しません。"
            : "通知はオフです。通知がなくても、仕事は画面から確認できます。");
    }

    private void enableWorkNotifications() {
        if (checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) != android.content.pm.PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS}, REQUEST_NOTIFICATIONS); return;
        }
        if (!getSystemService(android.app.NotificationManager.class).areNotificationsEnabled()) {
            notificationStatus.setText("Android側で通知がオフです。「通知の種類・音を変更」から許可してください。"); return;
        }
        notificationStatus.setText("通知の開始状態を確認しています…");
        final String enableRequest = UUID.randomUUID().toString();
        WorkNotifications.preferences(this).edit().putString("enableRequest", enableRequest).commit();
        worker.execute(() -> {
            try {
                JSONObject snapshot = new JSONObject(new ShellConnection(this).snapshot());
                WorkNotifications.sync(this, snapshot, null, true); // No burst of old notifications.
                WorkNotifications.activate(this, enableRequest);
                runOnUiThread(() -> { if (!isDestroyed()) updateNotificationStatus(); });
            } catch (Exception unavailable) {
                runOnUiThread(() -> { if (!isDestroyed()) notificationStatus.setText("仕事の状態を確認できません。通知を開始せず、再試行を待っています。"); });
            }
        });
    }

    @Override public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == REQUEST_NOTIFICATIONS) {
            if (grantResults.length > 0 && grantResults[0] == android.content.pm.PackageManager.PERMISSION_GRANTED) enableWorkNotifications();
            else updateNotificationStatus();
        }
    }

    private static boolean failedRuns(JSONObject work) {
        JSONArray runs = work.optJSONArray("runs");
        if (runs != null) for (int i = 0; i < runs.length(); i++) {
            String state = runs.optJSONObject(i).optString("state");
            if ("failed".equals(state) || "needs_review".equals(state)) return true;
        }
        return false;
    }

    private void render(JSONArray workItems) {
        latestWorks = workItems;
        boolean detail = focusedWorkId != null;
        workOverview.setVisibility(detail ? View.GONE : View.VISIBLE);
        workFilters.setVisibility(detail ? View.GONE : View.VISIBLE);
        newWorkButton.setVisibility(detail ? View.GONE : View.VISIBLE);
        pauseWorkButton.setVisibility(detail ? View.GONE : View.VISIBLE);
        String stateKey = workItems.toString() + workFilter + focusedWorkId + localWorkPaused;
        if (stateKey.equals(renderedWorkState)) return;
        renderedWorkState = stateKey; jobs.removeAllViews();
        if (focusedWorkId != null) {
            button(jobs, "‹ 仕事の一覧へ", () -> { focusedWorkId = null; renderedWorkState = null; render(latestWorks); scrollPageTop(2); });
            for (int i = 0; i < workItems.length(); i++) {
                JSONObject work = workItems.optJSONObject(i);
                if (work != null && focusedWorkId.equals(work.optString("id"))) { renderWorkDetail(work); return; }
            }
            label(jobs, "この仕事は表示範囲にありません。最新の状態を更新するか、一覧から確認してください。", 15);
            return;
        }
        label(jobs, "確認待ちの仕事から表示", 14);
        java.util.List<JSONObject> ordered = new ArrayList<>();
        for (int i = 0; i < workItems.length(); i++) {
            JSONObject work = workItems.optJSONObject(i);
            if (work != null && WorkPresentation.matches(workFilter, work.optString("state"))) ordered.add(work);
        }
        ordered.sort(java.util.Comparator.comparingInt(work -> WorkPresentation.priority(work.optString("state"), failedRuns(work))));
        for (JSONObject work : ordered) {
            String id = work.optString("id"), state = work.optString("state");
            if (!WorkPresentation.validId(id)) continue;
            boolean failed = failedRuns(work);
            LinearLayout card = ui.card(jobs); card.setTag("work-card-" + id);
            ui.badge(card, work.optBoolean("stopping")?"停止の確認中":work.optBoolean("stopUnconfirmed")?"停止できたか未確認":WorkPresentation.state(state, failed, localWorkPaused), failed ? ShellUi.WARNING : "review".equals(state) ? ShellUi.ACCENT : ShellUi.SUCCESS);
            label(card, work.optString("title", "端末内siの仕事") + (work.optBoolean("sample") ? " · サンプル" : ""), 21);

            workProgress(card, work);
            String action = failed ? "止まっている工程を確認" : "review".equals(state) ? "成果を確認する"
                : "completed".equals(state) ? "保存した成果を開く" : "cancelled".equals(state) ? "中止した記録を見る" : "進み具合を見る";
            Button open = button(card, action, () -> openWork(id));
            if ("review".equals(state) || failed) ui.primary(open);
        }
        if (ordered.isEmpty()) label(jobs, "review".equals(workFilter) ? "確認待ちの仕事はありません。" : "active".equals(workFilter)
            ? "進行中の仕事はありません。" : "まだ仕事はありません。「新しい依頼」から始めましょう。", 16);
    }

    private int workProgress(LinearLayout card, JSONObject work) {
        JSONArray runs = work.optJSONArray("runs"); int succeeded = 0, total = runs == null ? 0 : runs.length();
        if (runs != null) for (int i = 0; i < runs.length(); i++) if ("succeeded".equals(runs.optJSONObject(i).optString("state"))) succeeded++;
        JSONObject ideaProgress = work.optJSONObject("ideaProgress");
        if (ideaProgress != null) label(card, "アイデア " + ideaProgress.optInt("completed") + " / " + ideaProgress.optInt("target") + " 件を保存", 16);
        if (total > 0) {
            label(card, succeeded + " / " + total + " 工程が完了", 14);
            android.widget.ProgressBar bar = new android.widget.ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
            bar.setMax(total); bar.setProgress(succeeded); bar.setProgressTintList(android.content.res.ColorStateList.valueOf(ShellUi.ACCENT));
            bar.setContentDescription(total + "工程中" + succeeded + "工程が完了"); card.addView(bar, new LinearLayout.LayoutParams(-1, ui.dp(6)));
        }
        return succeeded;
    }

    private void renderWorkDetail(JSONObject work) {
        String id = work.optString("id"), state = work.optString("state"); boolean failed = failedRuns(work);
        LinearLayout card = ui.card(jobs); card.setTag("work-detail-" + id);
        ui.badge(card, work.optBoolean("stopping")?"停止の確認中":work.optBoolean("stopUnconfirmed")?"停止できたか未確認":WorkPresentation.state(state, failed, localWorkPaused), failed ? ShellUi.WARNING : ShellUi.ACCENT);
        label(card, work.optString("title", "端末内siの仕事"), 24);
        JSONObject agent=work.optJSONObject("agent");if(agent!=null)label(card,"エージェント: "+agent.optString("name")+"\n"+agentOrigin(agent.optString("source"))+(agent.optJSONArray("tools")!=null&&agent.optJSONArray("tools").length()>0?"\n使用ツール: "+toolNames(agent.optJSONArray("tools")):""),12);
        int succeeded = workProgress(card, work);
        JSONArray runs = work.optJSONArray("runs"); int total = runs == null ? 0 : runs.length();
        boolean hasArtifact = ("review".equals(state) || "completed".equals(state)) && !failed && total > 0 && succeeded == total;
        String hint = work.optBoolean("stopping") ? "依頼は取り消しました。AIの処理が終わるまで待っています。保存した成果は残っています。"
            : work.optBoolean("stopUnconfirmed") ? "依頼は取り消しました。AIの停止は未確認です。端末内AIの接続状態を確認してください。保存した成果は残っています。"
            : failed ? "途中で進められない工程があります。成功した工程はやり直しません。"
            : "review".equals(state) ? "成果ができました。内容を読んでから、確認メモを残してください。"
            : "completed".equals(state) ? "確認した成果は保存されています。いつでも表示・持出しできます。"
            : "cancelled".equals(state) ? "この仕事は中止しています。これまでの記録は残っています。"
            : localWorkPaused ? "端末の実行は一時停止中です。再開は一覧のボタンから行えます。"
            : "active".equals(state) ? "実行条件が整うと端末内で進めます。待機が続く場合は充電状態を確認してください。画面を離れても保存した仕事は残ります。"
            : "状態を確認できません。同じ操作を重ねず、最新の状態を読み直してください。";
        label(card, hint, 15);
        label(card, "次にすること: " + (work.optBoolean("stopping")?"AIの停止が確認できるまで、このまま待ってください。画面を離れても確認を続けます。":work.optBoolean("stopUnconfirmed")?"端末内AIの接続状態を確認し、同じ操作を重ねずに状態を読み直してください。":SkyLanguage.nextAction(state)), 15);
        if (failed && runs != null) for (int i=0;i<runs.length();i++) {
            JSONObject run = runs.optJSONObject(i);
            if (java.util.Set.of("failed", "needs_review").contains(run.optString("state"))) {
                label(card, WorkPresentation.issue(run.optString("error")), 14); break;
            }
        }
        if (hasArtifact) {
            label(card, "成果物", 18);
            LinearLayout originalPanel = disclosure(card, "元のデータと詳しい記録");
            TextView originalText = label(originalPanel, "読み込んでいます…", 13); originalText.setTextIsSelectable(true);
            button(originalPanel, "元のデータを保存", () -> chooseArtifactExport(id, true));
            TextView artifact = label(card, "読み込んでいます…", 16); artifact.setTextIsSelectable(true); artifact.setMaxLines(12);
            Runnable load = () -> worker.execute(() -> {
                try {
                    String output = new ShellConnection(this).result(id);
                    runOnUiThread(() -> { if (!isDestroyed() && id.equals(focusedWorkId)) { artifact.setText(SkyResultText.read(output)); originalText.setText(output); } });
                } catch (Exception unavailable) { runOnUiThread(() -> artifact.setText("成果物を読み込めません。もう一度表示してください。元の記録は残っています。")); }
            });
            load.run();
            Button expand = button(card, "全文を表示", () -> {});
            expand.setOnClickListener(view -> {
                boolean collapsed = artifact.getMaxLines() == 12;
                artifact.setMaxLines(collapsed ? Integer.MAX_VALUE : 12); expand.setText(collapsed ? "短く表示" : "全文を表示");
            });
            button(card, "ファイルに保存", () -> chooseArtifactExport(id, false));
            if ("review".equals(state)) {
                EditText note = field(card, "確認メモ（必須）", reviewDrafts.getOrDefault(id, ""), false);
                note.setSaveEnabled(false);
                note.addTextChangedListener(new android.text.TextWatcher() {
                    public void beforeTextChanged(CharSequence value, int start, int count, int after) { }
                    public void onTextChanged(CharSequence value, int start, int before, int count) { reviewDrafts.put(id, value.toString()); }
                    public void afterTextChanged(android.text.Editable value) { }
                });
                Button complete = button(card, "確認して完了", () -> {
                    String value = note.getText().toString();
                    if (value.trim().isEmpty()) { note.setError("確認した内容を入力してください"); return; }
                    perform(connection -> { connection.complete(id, value); return null; });
                }); ui.primary(complete);
            }
            // Read the result before the optional source-data controls.
            View sourceCard = (View) originalPanel.getParent();
            card.removeView(sourceCard); card.addView(sourceCard);
        }
        if ("active".equals(state) || "review".equals(state)) button(card, "この仕事を中止", () ->
            new AlertDialog.Builder(this).setTitle("この仕事を中止しますか？")
                .setMessage("この端末の仕事だけを中止します。保存した記録は残ります。クラウドの仕事は取り消しません。")
                .setNegativeButton("続ける", null).setPositiveButton("中止する", (dialog, which) -> perform(connection -> { connection.cancel(id); return null; })).show());
        if ("active".equals(state) && failed && !work.optBoolean("sample")) {
            JSONObject progress=work.optJSONObject("ideaProgress");
            if(progress!=null && progress.optBoolean("compactResumeAvailable")) {
                String label=progress.optInt("completed")+"件を残して続ける";String digest=progress.optString("checkpointDigest");
                ui.primary(button(card,label,() -> new AlertDialog.Builder(this).setTitle("保存した案を残して続けますか？")
                    .setMessage("保存済み"+progress.optInt("completed")+"件と同じモデルを保ち、指示を短くして次の工程から再開します。")
                    .setNegativeButton("戻る",null).setPositiveButton("続ける",(dialog,which) -> perform(connection -> {connection.compactReplanIdeas(id,digest,true);return null;})).show()));
            } else ui.primary(button(card, "止まった工程を再試行", () -> perform(connection -> { connection.retry(id); return null; })));
        }
        LinearLayout technical = disclosure(card, "工程と詳細");
        label(technical, "仕事ID: " + id, 12);
        JSONObject planner = work.optJSONObject("planner");
        label(technical, planner == null ? "端末内ツール · モデル不使用" : "Jennifer · " + planner.optString("profileId"), 12);
        if (runs != null) for (int i = 0; i < runs.length(); i++) {
            JSONObject run = runs.optJSONObject(i); String step = run.optString("state");
            String label = "succeeded".equals(step) ? "完了" : "running".equals(step) ? "実行中"
                : "failed".equals(step) || "needs_review".equals(step) ? "対応が必要" : "cancelled".equals(step) ? "中止" : "queued".equals(step) || "pending".equals(step) ? "待機中" : "結果を確認できません";
            label(technical, (i + 1) + ". " + WorkPresentation.stageLabel(run.optString("tool")) + " · " + label, 14);
        }
    }

    private void chooseArtifactExport(String id, boolean originalFormat) {
        artifactExportWorkId = id; artifactExportRaw = originalFormat;
        try {
            startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).setType("text/plain")
                .addCategory(Intent.CATEGORY_OPENABLE).putExtra(Intent.EXTRA_TITLE,
                    originalFormat ? "Skyの元データ.txt" : "Skyの成果.txt"), CREATE_ARTIFACT_DOCUMENT);
        } catch (android.content.ActivityNotFoundException unavailable) {
            artifactExportWorkId = null; artifactExportRaw = false;
            message.setText("保存先を選ぶアプリを利用できません。");
        }
    }

    private static String toolNames(JSONArray tools) {
        if (tools == null) return "使用なし";
        StringBuilder names = new StringBuilder();
        for (int i=0;i<tools.length();i++) {
            if (i>0) names.append(" → ");
            names.append(WorkPresentation.stageLabel(tools.optString(i)));
        }
        return names.toString();
    }

    private static String friendlyState(String state) {
        return SkyLanguage.executionState(state);
    }

    @Override public void onDestroy() {
        if(skyAgentDialog!=null){skyAgentDialog.dismiss();skyAgentDialog=null;}
        activityResumed = false;
        mainHandler.removeCallbacks(refreshModelChoice);
        localTaskHandler.removeCallbacks(localTaskRefresh);
        stopObservingCloudReconnect();
        deviceLinkHandler.removeCallbacks(deviceLinkPoll);
        cloudTaskHandler.removeCallbacks(cloudTaskRefresh);
        recoverySetupToken = null; restorePhraseForPicker = null;
        artifactExportWorkId = null; reviewDrafts.clear();
        clearDeviceCapabilityExpiry();
        if (recoveryPhraseView != null) recoveryPhraseView.setText("");
        if (recoveryPhraseInput != null) recoveryPhraseInput.setText("");
        if (voice != null) voice.close();
        if (backToHomeRegistered) getOnBackInvokedDispatcher().unregisterOnBackInvokedCallback(backToHome);
        controlWorker.shutdownNow(); worker.shutdownNow(); super.onDestroy();
    }
    private interface Action { Object run(ShellConnection connection) throws Exception; }
}
