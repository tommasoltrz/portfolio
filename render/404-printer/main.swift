import Metal; import CoreGraphics; import ImageIO; import Foundation; import UniformTypeIdentifiers
// usage: render out.png w h spp flags az el fov tx ty tz
let a = CommandLine.arguments; let W=Int(a[2])!, H=Int(a[3])!, spp=Int(a[4])!
func fl(_ i:Int)->Float{Float(a[i])!}
let cs=CGColorSpace(name:CGColorSpace.sRGB)!
func ctx(_ w:Int,_ h:Int)->CGContext{CGContext(data:nil,width:w,height:h,bitsPerComponent:8,bytesPerRow:w*4,space:cs,bitmapInfo:CGImageAlphaInfo.premultipliedLast.rawValue)!}
func save(_ c:CGContext,_ p:String){let d=CGImageDestinationCreateWithURL(URL(fileURLWithPath:p) as CFURL,UTType.png.identifier as CFString,1,nil)!;CGImageDestinationAddImage(d,c.makeImage()!,nil);CGImageDestinationFinalize(d)}
// ---- render
let dev=MTLCreateSystemDefaultDevice()!; let q=dev.makeCommandQueue()!
let opt=MTLCompileOptions(); let lib=try! dev.makeLibrary(source:String(contentsOfFile:"scene.metal",encoding:.utf8),options:opt)
let pso=try! dev.makeComputePipelineState(function:lib.makeFunction(name:"render")!)
let ad=MTLTextureDescriptor.texture2DDescriptor(pixelFormat:.rgba32Float,width:W,height:H,mipmapped:false); ad.usage=[.shaderRead,.shaderWrite]; ad.storageMode = .shared; let acc=dev.makeTexture(descriptor:ad)!
var zero=[Float](repeating:0,count:W*H*4); acc.replace(region:MTLRegionMake2D(0,0,W,H),mipmapLevel:0,withBytes:&zero,bytesPerRow:W*16)
struct U{var w,h,frame,flags:UInt32;var az,el,dist,fov,tx,ty,tz,pad:Float}
let rad=Float.pi/180; let t0=Date()
for i in 0..<spp { var u=U(w:UInt32(W),h:UInt32(H),frame:UInt32(i),flags:UInt32(a[5])!,az:fl(6)*rad,el:fl(7)*rad,dist:1200,fov:fl(8)*rad,tx:fl(9),ty:fl(10),tz:fl(11),pad:0)
 let cb=q.makeCommandBuffer()!,e=cb.makeComputeCommandEncoder()!; e.setComputePipelineState(pso); e.setTexture(acc,index:0); e.setBytes(&u,length:MemoryLayout<U>.size,index:0)
 e.dispatchThreadgroups(MTLSize(width:(W+7)/8,height:(H+7)/8,depth:1),threadsPerThreadgroup:MTLSize(width:8,height:8,depth:1)); e.endEncoding(); cb.commit(); cb.waitUntilCompleted(); if let er=cb.error {print(er);exit(1)} }
print("render",Date().timeIntervalSince(t0),"s")
acc.getBytes(&zero,bytesPerRow:W*16,from:MTLRegionMake2D(0,0,W,H),mipmapLevel:0)
if UInt32(a[5])! & 4 != 0 {
 for (name,rgb,f) in [("-shadow",UInt8(0),{(v:Float,p:Float,e:Float)->Float in (1-pow(v,1.25))*e}),("-pool",UInt8(255),{(v:Float,p:Float,e:Float)->Float in p*0.34})] {
  let o=ctx(W,H); let op=o.data!.assumingMemoryBound(to:UInt8.self); let n=Float(spp)
  for i in 0..<W*H { let v=zero[i*4]/max(zero[i*4+1],1e-6); let al=min(1,max(0,f(v,zero[i*4+2]/n,zero[i*4+3]/n)))
   let d=al*255+Float.random(in:0..<1); let q=UInt8(min(255,d)); for c in 0..<3 {op[i*4+c] = rgb==0 ? 0 : q}; op[i*4+3]=q }
  save(o,a[1]+name+".png") }
 exit(0)
}
let o=ctx(W,H); let op=o.data!.assumingMemoryBound(to:UInt8.self)
func tone(_ x:Float)->Float{ let v=max(0,x*0.98); let k:Float=0.7; let y = v<k ? v : k+(1-k)*(1-exp(-(v-k)/(1-k))); return y<=0.0031308 ? 12.92*y : 1.055*pow(y,1/2.4)-0.055 }
for i in 0..<W*H { let n=Float(spp); let al=min(1,max(0,zero[i*4+3]/n)); 
 let cov=al; for c in 0..<3 { let v = cov>0.001 ? tone(zero[i*4+c]/n/cov)*cov : 0; op[i*4+c]=UInt8(min(255,max(0,min(v,cov)*255+0.5))) }; op[i*4+3]=UInt8(cov*255+0.5) }
save(o,a[1])
