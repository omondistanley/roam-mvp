#import <React/RCTBridgeModule.h>

@interface RCT_EXTERN_MODULE(RoamKeychain, NSObject)

RCT_EXTERN_METHOD(setToken:(NSString *)token)
RCT_EXTERN_METHOD(getToken:(RCTPromiseResolveBlock)resolve reject:(RCTPromiseRejectBlock)reject)
RCT_EXTERN_METHOD(deleteToken)

@end
