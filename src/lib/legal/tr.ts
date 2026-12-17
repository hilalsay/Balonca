import { CONTACT_URL, CONTROLLER } from './meta';
import type { LegalTexts } from './types';

const who = CONTROLLER.name ? `Veri sorumlusu: ${CONTROLLER.name}.` : 'Veri sorumlusu, Balonca’yı kişisel bir proje olarak işleten kişidir.';
const contact = CONTROLLER.email
  ? `Başvurunu [${CONTROLLER.email}](mailto:${CONTROLLER.email}) adresine gönderebilirsin.`
  : `Balonca’yı işleten kişiye [GitHub’daki bildirim sayfasından](${CONTACT_URL}) ulaşabilirsin. O sayfa herkese açıktır: adını, e-postanı ya da başka bir kişisel bilgini yazma; yalnızca “KVKK başvurusu yapmak istiyorum” yazman yeterli. Kimliğini doğrulama ve yanıt için özel bir yol orada kararlaştırılır.`;

export const legalTr: LegalTexts = {
  notice: {
    title: 'KVKK Aydınlatma Metni',
    lead: 'Bu metin, 6698 sayılı Kişisel Verilerin Korunması Kanunu’nun (KVKK) 10. maddesine göre, Balonca’yı kullandığında hangi verinin ne için işlendiğini anlatır.',
    sections: [
      { h: 'Veri sorumlusu ve iletişim', body: [who, contact] },
      { h: 'Hangi veri, ne için, ne kadar süre', body: [
        { head: 'Veri|Amaç|Hukuki sebep|Süre'.split('|'), rows: [
          ['Hesap: e-posta adresin ve şifrenin geri çevrilemeyen özeti ya da Google kimlik numaran, kayıt tarihin, son görülme zamanın', 'Hesabını açmak ve seni tanımak', 'Sözleşmenin kurulması ve ifası (KVKK m.5/2-c)', 'Hesabını silene kadar'],
          ['Kaydettiğin kelimeler, bildiğin kelimeler, eklediğin metinler, açtığın videolar ve ayarların', 'Uygulamayı çalıştırmak ve her cihazında aynı içeriği göstermek', 'Sözleşmenin kurulması ve ifası (KVKK m.5/2-c)', 'Sen silene ya da hesabını silene kadar. Sildiğin kelimenin ve metnin içeriği hemen temizlenir; diğer cihazlarında da silinmesi için içeriksiz bir işaret (sildiğin kelimede kelimenin kendisi) 90 gün kalır'],
          ['Kendi metinlerinden üretilen çeviri, anlam, gramer ve ses dosyaları; yalnızca senin için yapılan yeni video çevirileri', 'Aynı cümleyi her açışta yeniden hesaplamamak', 'Sözleşmenin kurulması ve ifası (KVKK m.5/2-c)', 'En fazla 91 gün ya da hesabını silene kadar'],
          ['Oturum kaydı: oturumun açılış ve bitiş zamanı, tarayıcı bilgin', 'Oturumunu açık tutmak ve hesap güvenliği', 'Meşru menfaat (KVKK m.5/2-f)', '30 gün; süresi dolan kayıt en geç bir gün sonra silinir'],
          ['Kullanım kayıtları: kayıt ve giriş zamanları, etkin olduğun dakikalar, video ve metin açma, kelime kaydetme (dili), kart tekrarı (verdiğin not), “bu anlam yanlış” bildirimin (kelime, gösterilen anlam, video)', 'Hizmeti işletmek ve iyileştirmek', 'Meşru menfaat (KVKK m.5/2-f)', '180 gün'],
          ['Sunucu erişim kaydı: IP adresin, istek zamanı, istenen adres, tarayıcı bilgin. Bu kayıt hesabına bağlanmaz. IP adresin başına deneme sayısı ayrıca bellekte en fazla 24 saat tutulur', 'Güvenlik, hata bulma ve kötüye kullanımı sınırlama', 'Meşru menfaat (KVKK m.5/2-f)', 'En fazla 15 gün'],
          ['Bu metni okuduğunun kaydı: metnin sürümü, dili ve zaman', 'Bilgilendirmenin yapıldığını gösterebilmek', 'Meşru menfaat (KVKK m.5/2-f)', 'Hesabını silene kadar'],
          ['Yedekler: hesap veritabanının her gece alınan kopyası', 'Arıza durumunda verini geri getirebilmek', 'Meşru menfaat (KVKK m.5/2-f)', 'En fazla 15 gün'],
        ] },
        'Balonca senden sağlık, din, siyasi görüş ya da KVKK m.6’da sayılan diğer özel nitelikli verileri istemez. Metinlerine bu tür bilgileri ya da başkalarının özel bilgilerini ekleme.',
      ] },
      { h: 'Veriler nasıl toplanır', body: ['Sitedeki formlardan, Google ile girişten ve uygulamayı kullanımından, tamamen otomatik yolla toplanır.'] },
      { h: 'Kime, ne için aktarılır', body: [
        { head: 'Alıcı|Amaç|Giden veri|Ülke'.split('|'), rows: [
          ['Keyubu (sunucu sağlayıcısı)', 'Sitenin ve veritabanının çalıştığı sunucuyu barındırmak', 'Yukarıdaki tabloda yazan, sunucuda duran verilerin tamamı', 'Türkiye'],
          ['Google LLC (Google ile giriş)', 'Yalnızca Google ile girmeyi seçersen kimliğini doğrulamak', 'Google’ın giriş sayfası açılır; Google IP adresini ve Balonca’ya girdiğini görür. Balonca’ya yalnızca e-postan ve Google kimlik numaran gelir', 'ABD'],
          ['Google LLC (YouTube)', 'Videoyu oynatmak ve küçük resimleri göstermek; sunucumuzun altyazıyı alması', 'Tarayıcından: IP adresin, tarayıcı bilgin, açtığın video. Sunucumuzdan: yalnızca video numarası', 'ABD'],
          ['Wikimedia Foundation (Wiktionary)', 'Kelimenin sözlük anlamını bulmak', 'Yalnızca sorulan kelime; sunucumuz sorar, kimin sorduğu iletilmez', 'ABD'],
        ] },
        'Yapay zekâ çevirisi ve kelime anlamı için cümleler, Balonca’ya bağlı ayrı bir bilgisayarda çalışan açık bir dil modeline (Ollama) gönderilir. Cümlelerle birlikte adın, e-postan ya da hesap numaran gitmez ve cümleler bir yapay zekâ şirketine gönderilmez.',
        'Okumada “cihazın sesi”ni seçersen cümleyi tarayıcın seslendirir. Bazı tarayıcılar bunun için cümleyi kendi üreticisinin sunucusuna gönderir; bu Balonca’nın denetiminde değildir. Balonca sesi bizim sunucumuzda üretilir.',
        'Verilerin satılmaz ve reklam için kullanılmaz. Yetkili kurumların hukuka uygun talepleri bunun dışındadır.',
      ] },
      { h: 'Kim görebilir', body: [{ list: [
        'Video altyazıları ve çevirileri bütün kullanıcılarla ortaktır. Kimin istediği gösterilmez.',
        'Kendi metinlerinin çevirileri yalnızca senin hesabında görünür.',
        'Yönetici, yönetim panelinde e-posta adresini, kayıt ve son görülme zamanını, kelime, metin ve video sayını, etkin dakikalarını ve gönderdiğin “bu anlam yanlış” bildirimlerini görebilir. Panelde metinlerin ve kelime listen gösterilmez.',
        'Sunucuyu yöneten kişiler, bakım için veritabanına teknik olarak erişebilir.',
      ] }] },
      { h: 'Verini indirmek ve silmek', body: [{ list: [
        'İndirmek için: Ayarlar → Hesabım → Verilerimi indir.',
        'Silmek için: Ayarlar → Hesabım → Hesabımı sil. Verilerin sunucudan hemen, yedeklerden en geç 15 gün içinde silinir. Sunucu erişim kaydı da en geç 15 gün içinde silinir.',
        'Bu tarayıcıdaki kopya da hesap silme sırasında temizlenir. Başka cihazlarındaki kopyayı o cihazın tarayıcı verilerini temizleyerek silersin.',
      ] }] },
      { h: 'Hakların (KVKK m.11)', body: [
        'Veri sorumlusuna başvurarak şunları isteyebilirsin:',
        { list: [
          'Kişisel verinin işlenip işlenmediğini öğrenmek',
          'İşlenmişse buna ilişkin bilgi istemek',
          'İşlenme amacını ve amacına uygun kullanılıp kullanılmadığını öğrenmek',
          'Yurt içinde veya yurt dışında aktarıldığı üçüncü kişileri bilmek',
          'Eksik veya yanlış işlenmişse düzeltilmesini istemek',
          'KVKK m.7’deki şartlar çerçevesinde silinmesini veya yok edilmesini istemek',
          'Düzeltme, silme ve yok etme işlemlerinin, verinin aktarıldığı üçüncü kişilere bildirilmesini istemek',
          'Verinin yalnızca otomatik sistemlerle analiz edilmesi sonucu aleyhine bir sonuç çıkmasına itiraz etmek',
          'Kanuna aykırı işleme nedeniyle zarara uğrarsan zararın giderilmesini istemek',
        ] },
        contact,
        'Başvurun en geç 30 gün içinde yanıtlanır. Yanıttan memnun kalmazsan Kişisel Verileri Koruma Kurulu’na şikâyette bulunabilirsin.',
      ] },
      { h: 'Değişiklikler', body: ['Bu metin değişirse sürüm numarası ve tarihi güncellenir. Önemli bir değişiklikte, girişten sonra bir kez haber verilir.'] },
    ],
  },
  cookies: {
    title: 'Çerez ve Yerel Depolama Bilgisi',
    lead: 'Balonca’da reklam ya da izleme çerezi yoktur. Aşağıdakiler yalnızca giriş yapman ve uygulamanın çalışması için gereklidir; bu yüzden bir çerez izni penceresi görmezsin.',
    sections: [
      { h: 'Çerezler', body: [{ head: 'Ad|Amaç|Süre'.split('|'), rows: [
        ['balonca_sid', 'Oturumunu açık tutar', '30 gün ya da çıkış yapana kadar'],
        ['balonca_g', 'Google ile girişin seni başlatan tarayıcıya döndüğünü doğrular', '10 dakika; giriş bitince silinir'],
      ] }] },
      { h: 'Tarayıcındaki yerel depolama', body: [{ head: 'Ad|Amaç|Süre'.split('|'), rows: [
        ['balonca (IndexedDB)', 'Kelimelerin, metinlerin, altyazıların, son açtığın videolar ve ayarların bu cihazdaki kopyası', 'Hesabını silene ya da tarayıcı verilerini temizleyene kadar; çıkış yapınca silinmez'],
        ['balonca.theme', 'Seçtiğin görünüm (açık, koyu)', 'Tarayıcı verilerini temizleyene kadar'],
        ['balonca.locale', 'Seçtiğin arayüz dili', 'Tarayıcı verilerini temizleyene kadar'],
        ['balonca.tourOffered, balonca.tourOffered.text', 'Tanıtım turunun bir kez önerildiğini hatırlar', 'Tarayıcı verilerini temizleyene kadar'],
        ['balonca.afterLogin (oturum deposu)', 'Girişten sonra gitmek istediğin sayfaya dönmeni sağlar', 'Girişe ya da sekmeyi kapatana kadar'],
      ] }, 'Ortak bir bilgisayar kullanıyorsan, çıkış yaptıktan sonra tarayıcının site verilerini de temizle.'] },
      { h: 'YouTube', body: [
        'Videonun küçük resimleri i.ytimg.com adresinden gelir. Ana sayfada ya da video kütüphanesinde bir küçük resim gördüğünde tarayıcın Google’a bağlanır ve Google IP adresini görür.',
        'Oynatıcı yalnızca sen bir video açınca yüklenir: kodu youtube.com, videonun kendisi gizliliği artırılmış youtube-nocookie.com adresinden gelir. Google o sırada IP adresini, tarayıcı bilgini ve açtığın videoyu görür; videoyu oynatınca tarayıcına kendi kayıtlarını yazabilir. Bunlar için [Google’ın gizlilik politikası](https://policies.google.com/privacy?hl=tr) geçerlidir.',
      ] },
      { h: 'Silmek', body: ['Çerezleri ve yerel depolamayı tarayıcının “site verilerini temizle” seçeneğiyle silebilirsin. Hesabındaki veriler bundan etkilenmez. Ayrıntılar için [Aydınlatma Metni](#/aydinlatma).'] },
    ],
  },
  terms: {
    title: 'Kullanım Koşulları',
    lead: 'Balonca, videolarla ve metinlerle dil öğrenmek için ücretsiz, kişisel bir projedir.',
    sections: [
      { h: 'Hesabın', body: [{ list: [
        'Şifreni ve şifre linkini kimseyle paylaşma.',
        'Hesabını istediğin an Ayarlar → Hesabım bölümünden silebilirsin.',
        'Hizmeti bozmaya çalışan ya da başkalarına zarar veren hesaplar kapatılabilir.',
      ] }] },
      { h: 'Eklediğin metinler', body: [{ list: [
        'Yalnızca kullanma hakkın olan metinleri ekle.',
        'Kimlik ya da sağlık bilgisi, şifre veya başkasına ait özel bilgi içeren belge ekleme.',
        'Metinlerin senindir. Balonca onları yalnızca sana göstermek, seslendirmek ve çevirmek için işler.',
      ] }] },
      { h: 'Videolar', body: ['Videolar YouTube’un resmi oynatıcısıyla gösterilir ve YouTube’un kendi koşullarına tabidir. Videolar indirilmez. İçerik sahiplerinin haklarına saygı göster.'] },
      { h: 'Çeviriler ve anlamlar', body: ['Çevirileri yapay zekâ yapar ve hata içerebilir. Resmî, hukuki ya da tıbbi işler için bunlara güvenme.'] },
      { h: 'Hizmetin sürekliliği', body: ['Balonca kesintisiz çalışma sözü vermez; özellikler değişebilir ya da hizmet durabilir. Önemli verilerin için Ayarlar → Veri bölümünden yedek al. Bu madde, kanundan doğan haklarını sınırlamaz.'] },
      { h: 'İletişim', body: [CONTROLLER.email ? `Sorular için: [${CONTROLLER.email}](mailto:${CONTROLLER.email}).` : `Sorunları [GitHub’daki bildirim sayfasına](${CONTACT_URL}) yazabilirsin. Sayfa herkese açıktır; kişisel bilgi yazma.`, 'Kişisel verilerin için [Aydınlatma Metni](#/aydinlatma) geçerlidir.'] },
    ],
  },
};
