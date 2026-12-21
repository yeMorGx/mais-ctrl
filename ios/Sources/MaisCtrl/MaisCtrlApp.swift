import SwiftUI
import WebKit
import LocalAuthentication

private let siteURL = URL(string: "https://mais-ctrl.vercel.app/dashboard")!

@main
struct MaisCtrlApp: App {
    @Environment(\.scenePhase) private var scenePhase
    @State private var unlocked = false

    var body: some Scene {
        WindowGroup {
            Group {
                if unlocked {
                    SiteView()
                } else {
                    LockView { unlocked = true }
                }
            }
            .background(Color(red: 11 / 255, green: 16 / 255, blue: 14 / 255).ignoresSafeArea())
            .preferredColorScheme(.dark)
            .onChange(of: scenePhase) { _, phase in
                if phase == .background { unlocked = false }
            }
        }
    }
}

/// Site do +Ctrl dentro do app. A sessão continua a mesma da web: mesma conta, mesmo banco.
struct SiteView: View {
    var body: some View {
        WebView(url: siteURL)
            .ignoresSafeArea(edges: .bottom)
    }
}

struct WebView: UIViewRepresentable {
    let url: URL

    func makeUIView(context: Context) -> WKWebView {
        let view = WKWebView(frame: .zero, configuration: WKWebViewConfiguration())
        view.allowsBackForwardNavigationGestures = true
        view.load(URLRequest(url: url))
        return view
    }

    func updateUIView(_ uiView: WKWebView, context: Context) {}
}

/// Face ID antes de mostrar os dados. Se o aparelho não tiver biometria, usa a senha do celular.
struct LockView: View {
    let onUnlock: () -> Void
    @State private var message: String?

    var body: some View {
        VStack(spacing: 20) {
            Text("+Ctrl").font(.largeTitle.bold())
            Button("Desbloquear") { authenticate() }
                .buttonStyle(.borderedProminent)
                .tint(Color(red: 31 / 255, green: 209 / 255, blue: 138 / 255))
            if let message { Text(message).font(.footnote).foregroundStyle(.secondary) }
        }
        .onAppear { authenticate() }
    }

    private func authenticate() {
        let context = LAContext()
        var error: NSError?
        let policy: LAPolicy = .deviceOwnerAuthentication
        guard context.canEvaluatePolicy(policy, error: &error) else {
            message = "Este aparelho não tem bloqueio de tela ativo."
            return
        }
        context.evaluatePolicy(policy, localizedReason: "Abrir o MaisCtrl") { success, _ in
            Task { @MainActor in
                if success { onUnlock() } else { message = "Não foi possível confirmar. Tente de novo." }
            }
        }
    }
}
