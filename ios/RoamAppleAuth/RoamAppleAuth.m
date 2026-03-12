#import <React/RCTBridgeModule.h>

@interface RCT_EXTERN_MODULE(RoamAppleAuth, NSObject)

RCT_EXTERN_METHOD(signIn:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject)

@end
