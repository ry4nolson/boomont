import tifffile,numpy as np,math
from scipy.ndimage import map_coordinates
from PIL import Image
LAT0,LON0=30.0860,-94.1018;MLAT=111132.0;MLON=111320.0*math.cos(math.radians(LAT0))
def utm(lat,lon):  # zone 15
    a=6378137.0;e2=0.00669437999014;k0=.9996;p=np.radians(lat);l=np.radians(lon+93);N=a/np.sqrt(1-e2*np.sin(p)**2);T=np.tan(p)**2;ep=e2/(1-e2);C=ep*np.cos(p)**2;A=l*np.cos(p)
    M=a*((1-e2/4-3*e2**2/64-5*e2**3/256)*p-(3*e2/8+3*e2**2/32+45*e2**3/1024)*np.sin(2*p)+(15*e2**2/256+45*e2**3/1024)*np.sin(4*p)-(35*e2**3/3072)*np.sin(6*p))
    return 500000+k0*N*(A+(1-T+C)*A**3/6),k0*(M+N*np.tan(p)*(A*A/2+(5-T+9*C+4*C*C)*A**4/24))
def sample(f,x,y,order=1):
    im=tifffile.imread(f).astype(np.float32);im=im if im.ndim==3 else im[...,None];E,N=utm(LAT0-y/MLAT,LON0+x/MLON);c=(E-300000)/10-.5;r=(3400020-N)/10-.5
    return np.stack([map_coordinates(im[...,i],[r,c],order=order,mode='nearest') for i in range(im.shape[2])],-1)
if __name__=='__main__':
    C=8;x=np.arange(-15100,6900,C)+C/2;y=np.arange(-15700,17500,C)+C/2;X,Y=np.meshgrid(x,y);a=sample('tci.tif',X,Y);np.save('s2.npy',a);Image.fromarray(np.clip(a,0,255).astype(np.uint8)).save('s2.jpg',quality=90);print(a.shape)
