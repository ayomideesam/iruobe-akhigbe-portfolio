/** The small part of WebGL2 this scene needs. No library: the whole engine is a few KB. */
export type GL = WebGL2RenderingContext;

export class Program {
  readonly handle: WebGLProgram;
  private readonly shaders: WebGLShader[] = [];
  private readonly locations = new Map<string, WebGLUniformLocation | null>();

  /** Only starts the work. Asking for a result here would block the page until the driver has finished. */
  constructor(private readonly gl: GL, vertex: string, fragment: string) {
    this.handle = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type);
      if (!shader) throw new Error('Shader could not be created');
      gl.shaderSource(shader, '#version 300 es\nprecision highp float;\nprecision highp int;\n' + source);
      gl.compileShader(shader);
      gl.attachShader(this.handle, shader);
      this.shaders.push(shader);
    }
    gl.linkProgram(this.handle);
  }

  /** Whether the driver is done, for drivers that compile in the background. Others count as done. */
  done(parallel: KHR_parallel_shader_compile | null): boolean {
    return !parallel || this.gl.isContextLost() || !!this.gl.getProgramParameter(this.handle, parallel.COMPLETION_STATUS_KHR);
  }

  /** Throws the driver's message if the program is unusable. */
  verify(): void {
    const { gl } = this;
    if (!gl.isContextLost() && !gl.getProgramParameter(this.handle, gl.LINK_STATUS)) {
      const log = this.shaders.map(s => gl.getShaderInfoLog(s)).join('') || gl.getProgramInfoLog(this.handle);
      throw new Error(log || 'Program failed to link');
    }
    this.shaders.forEach(s => gl.deleteShader(s));
    this.shaders.length = 0;
  }

  use(): this { this.gl.useProgram(this.handle); return this; }

  private at(name: string): WebGLUniformLocation | null {
    let loc = this.locations.get(name);
    if (loc === undefined) this.locations.set(name, loc = this.gl.getUniformLocation(this.handle, name));
    return loc;
  }
  f(name: string, x: number): this { this.gl.uniform1f(this.at(name), x); return this; }
  i(name: string, x: number): this { this.gl.uniform1i(this.at(name), x); return this; }
  v2(name: string, x: number, y: number): this { this.gl.uniform2f(this.at(name), x, y); return this; }
  v3(name: string, v: ArrayLike<number>): this { this.gl.uniform3f(this.at(name), v[0], v[1], v[2]); return this; }
  v4(name: string, v: ArrayLike<number>): this { this.gl.uniform4f(this.at(name), v[0], v[1], v[2], v[3]); return this; }
}

/** A colour target, used for the scene, its mirror image and the bloom. */
export class Target {
  readonly texture: WebGLTexture;
  private readonly fbo: WebGLFramebuffer;

  constructor(private readonly gl: GL, readonly w: number, readonly h: number, hdr: boolean) {
    this.texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, hdr ? gl.RGBA16F : gl.RGBA8, w, h);
    smooth(gl);
    this.fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.texture, 0);
  }

  bind(): void {
    this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, this.fbo);
    this.gl.viewport(0, 0, this.w, this.h);
  }

  destroy(): void {
    this.gl.deleteFramebuffer(this.fbo);
    this.gl.deleteTexture(this.texture);
  }
}

function smooth(gl: GL): void {
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
}

/** `w` and `h` are always those of the full picture. `light` is how much smaller this copy is: 1 for the picture itself. */
export interface Picture { texture: WebGLTexture; w: number; h: number; light: number }

export async function loadBitmap(url: string, signal: AbortSignal): Promise<ImageBitmap> {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  const bitmap = await createImageBitmap(await response.blob(), { premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none' });
  signal.throwIfAborted();
  return bitmap;
}

/** Downloads and uploads one image. Decoding happens off the main thread. */
export async function loadPicture(gl: GL, url: string, signal: AbortSignal, light = 1): Promise<Picture> {
  const bitmap = await loadBitmap(url, signal);
  const picture = pictureOf(gl, bitmap, light);
  bitmap.close();
  return picture;
}

/** The same for something drawn here: the browser keeps a canvas unpremultiplied as far as WebGL can tell. */
export function drawnPicture(gl: GL, source: HTMLCanvasElement, light = 1): Picture {
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const picture = pictureOf(gl, source, light);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  return picture;
}

export function pictureOf(gl: GL, source: ImageBitmap | HTMLCanvasElement, light = 1): Picture {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, source);
  smooth(gl);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.generateMipmap(gl.TEXTURE_2D);
  return { texture, w: source.width / light, h: source.height / light, light };
}
