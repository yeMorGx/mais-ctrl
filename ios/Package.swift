// swift-tools-version: 6.0
// Conferir com `xtool new` antes do primeiro build: o template atual do xtool é a referência.
import PackageDescription

let package = Package(
    name: "MaisCtrl",
    platforms: [.iOS("17.0")],
    products: [
        .executable(name: "MaisCtrl", targets: ["MaisCtrl"]),
    ],
    targets: [
        .executableTarget(name: "MaisCtrl", path: "Sources/MaisCtrl"),
    ]
)
