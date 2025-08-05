import ARThreeEngine from "@/engine/ar-three-engine";
import GUIView from "@/gui/guiView";
import Stats from "stats.js";

export default class ARApp {
  private stats!: Stats;
  private el: HTMLElement;
  private arEngine: ARThreeEngine | null = null;
  private gui: GUIView | null = null;
  public assets: Record<string, any> = {};
  private handlerAnimate: () => void;
  private raf: number;

  constructor() {}

  init(container: HTMLElement, assets: Record<string, any> = {}): void {
    this.el = container;
    this.assets = assets;
    console.log(this.assets);

    this.initStats();
    this.initAREngine();
    this.initGUI();
    this.addListeners();
    this.startRenderLoop();
    this.resize();
  }

  private initAREngine(): void {
    this.arEngine = new ARThreeEngine(this);
    this.el.appendChild(this.arEngine.renderer.domElement);
  }

  private initGUI(): void {
    this.gui = new GUIView(this);
  }

  private initStats(): void {
    this.stats = new Stats();
    this.stats.showPanel(0);

    const dom = this.stats.dom;
    dom.style.position = "fixed";
    dom.style.top = "0px";
    dom.style.left = "0px";
    dom.style.zIndex = "9999999";

    document.body.appendChild(this.stats.dom);
  }

  private addListeners(): void {
    this.handlerAnimate = this.animate.bind(this);
    window.addEventListener("resize", this.resize.bind(this));
  }

  private startRenderLoop(): void {
    // Note: In AR mode, the renderer's setAnimationLoop handles the animation
    // We don't need requestAnimationFrame for AR
    if (!this.arEngine?.renderer.xr.isPresenting) {
      this.animate();
    }
  }

  animate(): void {
    this.stats.begin();
    this.update();
    this.render();
    this.stats.end();

    // Only continue RAF loop if not in AR mode
    if (!this.arEngine?.renderer.xr.isPresenting) {
      this.raf = requestAnimationFrame(this.handlerAnimate);
    }
  }

  private update(): void {
    if (this.arEngine) this.arEngine.update();
  }

  private render(): void {
    if (this.arEngine) this.arEngine.render();
  }

  private resize(): void {
    const vw = this.el?.offsetWidth || window.innerWidth;
    const vh = this.el?.offsetHeight || window.innerHeight;
    if (this.arEngine) this.arEngine.resize(vw, vh);
  }

  // Public methods to interact with the AR engine
  addObjectToScene(object: THREE.Object3D): void {
    if (this.arEngine) {
      this.arEngine.addObject(object);
    }
  }

  getScene(): THREE.Scene | null {
    return this.arEngine?.getScene() || null;
  }

  getCamera(): THREE.PerspectiveCamera | null {
    return this.arEngine?.getCamera() || null;
  }

  // Method to check if AR is supported
  static isARSupported(): boolean {
    return "xr" in navigator;
  }
}
