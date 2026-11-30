// Danh sách tình huống nhập vai. "demo" là kịch bản mẫu dùng khi chưa có API key.
const SCENARIOS = [
  {
    id: "cafe", emoji: "☕", title: "Gọi đồ ở quán cà phê",
    desc: "Bạn vào một quán cà phê ở New York và gọi đồ uống, đồ ăn.",
    aiRole: "Barista (Emma)", userRole: "Khách hàng",
    setting: "A busy coffee shop in New York. The AI is Emma, a friendly barista. The user is a customer ordering drinks and food.",
    goals: ["Gọi một đồ uống (chọn size)", "Hỏi về đồ ăn kèm", "Hỏi giá và thanh toán"],
    vocab: ["latte", "to go / for here", "oat milk", "a small / medium / large", "receipt", "pastry"],
    demo: [
      { en: "Hi there! Welcome to Sunrise Coffee. What can I get for you today?", vi: "Xin chào! Chào mừng đến Sunrise Coffee. Hôm nay tôi có thể lấy gì cho bạn?", s: ["Can I get a latte, please?", "What do you recommend?"] },
      { en: "Great choice! What size would you like — small, medium, or large?", vi: "Lựa chọn tuyệt vời! Bạn muốn cỡ nào — nhỏ, vừa hay lớn?", s: ["A medium, please.", "Large, with oat milk please."] },
      { en: "Sure. Is that for here or to go? And would you like anything to eat?", vi: "Được ạ. Bạn dùng ở đây hay mang đi? Bạn có muốn ăn gì không?", s: ["To go, please. Do you have croissants?", "For here. No food, thanks."] },
      { en: "Alright! That comes to $6.50. Will you be paying by card or cash?", vi: "Được rồi! Tổng cộng 6,50 đô. Bạn trả bằng thẻ hay tiền mặt?", s: ["By card, please.", "Cash. Here you go."] },
      { en: "Perfect, thank you! Your order will be ready in a few minutes. Have a lovely day!", vi: "Tuyệt, cảm ơn bạn! Đồ của bạn sẽ có trong vài phút. Chúc bạn một ngày tốt lành!", s: ["Thank you, you too!", "Thanks! Have a nice day."] }
    ]
  },
  {
    id: "restaurant", emoji: "🍽️", title: "Gọi món ở nhà hàng",
    desc: "Bạn ăn tối ở một nhà hàng tại Chicago: xem thực đơn, gọi món, hỏi thành phần và tính tiền.",
    aiRole: "Phục vụ bàn (Daniel)", userRole: "Thực khách",
    setting: "A casual American restaurant in Chicago at dinner time. The AI is Daniel, a friendly waiter. The user is a diner who has just been seated and wants to order a meal, ask about the dishes, and pay at the end.",
    goals: ["Xin thực đơn / hỏi món nên thử", "Gọi món chính và đồ uống", "Hỏi về thành phần hoặc báo dị ứng", "Gọi tính tiền và thanh toán"],
    vocab: ["menu", "starter / main course / dessert", "I'd like…", "What do you recommend?", "medium-rare / well-done", "allergic to", "side dish", "the check / the bill", "tip", "Can I get this to go?"],
    demo: [
      { en: "Good evening! Welcome to Lakeside Grill. Here's your menu. Can I start you off with something to drink?", vi: "Chào buổi tối! Chào mừng đến Lakeside Grill. Đây là thực đơn. Bạn muốn uống gì trước không?", s: ["Just water, please.", "What do you recommend?"] },
      { en: "Our grilled salmon and the ribeye steak are very popular tonight. Are you ready to order?", vi: "Món cá hồi nướng và bít tết ribeye tối nay được gọi nhiều lắm. Bạn sẵn sàng gọi món chưa?", s: ["I'd like the ribeye steak, please.", "Does the salmon come with a side dish?"] },
      { en: "Great choice! How would you like your steak cooked — rare, medium-rare, or well-done?", vi: "Lựa chọn tuyệt vời! Bạn muốn bít tết chín thế nào — tái, tái vừa, hay chín kỹ?", s: ["Medium-rare, please.", "Well-done, please. I'm allergic to peanuts, by the way."] },
      { en: "Got it. It comes with fries or a salad. Which would you prefer?", vi: "Đã rõ. Món này kèm khoai tây chiên hoặc salad. Bạn chọn món nào?", s: ["A salad, please.", "Fries, please. And a lemonade."] },
      { en: "Here you go. How was everything? Would you like to see the dessert menu?", vi: "Của bạn đây. Mọi thứ thế nào ạ? Bạn có muốn xem thực đơn tráng miệng không?", s: ["It was delicious. Just the check, please.", "No, thanks. Can I pay by card?"] },
      { en: "Of course! Here's your check. I'll be right back for your card. Thanks for dining with us!", vi: "Tất nhiên! Đây là hoá đơn. Tôi sẽ quay lại lấy thẻ của bạn. Cảm ơn bạn đã dùng bữa với chúng tôi!", s: ["Thank you! Have a good night.", "Keep the change. Thanks!"] }
    ]
  },
  {
    id: "airport", emoji: "✈️", title: "Làm thủ tục ở sân bay",
    desc: "Check-in chuyến bay, gửi hành lý và hỏi cổng ra máy bay.",
    aiRole: "Nhân viên check-in (Mark)", userRole: "Hành khách",
    setting: "An airline check-in counter at Heathrow Airport. The AI is Mark, a check-in agent. The user is a passenger flying to Singapore.",
    goals: ["Đưa hộ chiếu & vé", "Gửi hành lý", "Chọn chỗ ngồi", "Hỏi cổng & giờ lên máy bay"],
    vocab: ["passport", "boarding pass", "carry-on", "checked baggage", "aisle / window seat", "gate", "delayed"],
    demo: [
      { en: "Good morning! May I see your passport and booking reference, please?", vi: "Chào buổi sáng! Cho tôi xem hộ chiếu và mã đặt chỗ được không?", s: ["Sure, here you are.", "Here's my passport. I booked online."] },
      { en: "Thank you. Are you checking any bags today?", vi: "Cảm ơn. Hôm nay bạn có gửi hành lý không?", s: ["Yes, just one suitcase.", "No, only a carry-on."] },
      { en: "Okay. Would you prefer a window or an aisle seat?", vi: "Được. Bạn thích ghế cạnh cửa sổ hay cạnh lối đi?", s: ["A window seat, please.", "Aisle, if possible."] },
      { en: "All done. Here's your boarding pass. You'll be boarding at gate 23 at 10:15.", vi: "Xong rồi. Đây là thẻ lên máy bay. Bạn lên máy bay ở cổng 23 lúc 10:15.", s: ["How do I get to gate 23?", "Is the flight on time?"] },
      { en: "Just go through security and follow the signs. Have a pleasant flight!", vi: "Bạn chỉ cần qua cửa an ninh và đi theo biển chỉ dẫn. Chúc chuyến bay vui vẻ!", s: ["Thank you very much!", "Thanks for your help."] }
    ]
  },
  {
    id: "interview", emoji: "💼", title: "Phỏng vấn xin việc",
    desc: "Phỏng vấn cho vị trí Marketing tại một công ty quốc tế.",
    aiRole: "Quản lý tuyển dụng (Ms. Johnson)", userRole: "Ứng viên",
    setting: "A job interview for a Marketing Executive position at an international tech company. The AI is Ms. Johnson, the hiring manager. The user is the candidate.",
    goals: ["Giới thiệu bản thân", "Nói về điểm mạnh/yếu", "Kể một kinh nghiệm", "Đặt câu hỏi cho nhà tuyển dụng"],
    vocab: ["strength / weakness", "teamwork", "deadline", "achievement", "I'm passionate about…", "career goals"],
    demo: [
      { en: "Good afternoon, thanks for coming in. Could you start by telling me a little about yourself?", vi: "Chào buổi chiều, cảm ơn bạn đã đến. Bạn có thể bắt đầu bằng việc giới thiệu đôi chút về bản thân không?", s: ["Sure. I graduated in marketing and have two years of experience.", "Thank you for having me. My name is…"] },
      { en: "Interesting. What would you say is your greatest strength?", vi: "Thú vị đấy. Bạn nghĩ điểm mạnh lớn nhất của mình là gì?", s: ["I'm very creative and organized.", "I work well under pressure."] },
      { en: "Can you tell me about a time you faced a challenge at work and how you handled it?", vi: "Bạn có thể kể về một lần gặp khó khăn trong công việc và bạn đã xử lý thế nào không?", s: ["Once, our campaign was behind schedule, so I…", "In my last job, a client was unhappy, and I…"] },
      { en: "Great. Where do you see yourself in five years?", vi: "Tuyệt. Bạn thấy mình ở đâu trong 5 năm tới?", s: ["I hope to lead a marketing team.", "I want to grow my skills in digital marketing."] },
      { en: "Thank you. Do you have any questions for me?", vi: "Cảm ơn bạn. Bạn có câu hỏi nào cho tôi không?", s: ["What does a typical day look like?", "What are the next steps in the process?"] }
    ]
  },
  {
    id: "hotel", emoji: "🏨", title: "Nhận phòng khách sạn",
    desc: "Check-in khách sạn, hỏi về tiện ích và báo sự cố phòng.",
    aiRole: "Lễ tân (Sophie)", userRole: "Khách lưu trú",
    setting: "The front desk of a hotel in Sydney. The AI is Sophie, the receptionist. The user is a guest checking in with a reservation.",
    goals: ["Báo đặt phòng", "Hỏi giờ ăn sáng & Wi-Fi", "Yêu cầu dịch vụ thêm"],
    vocab: ["reservation", "check-in / check-out", "key card", "room service", "breakfast included", "late check-out"],
    demo: [
      { en: "Good evening and welcome to the Harbour Hotel! Do you have a reservation with us?", vi: "Chào buổi tối và chào mừng đến khách sạn Harbour! Bạn có đặt phòng trước không?", s: ["Yes, under the name Nguyen.", "Yes, I booked a double room."] },
      { en: "I've found it — a double room for three nights. Could I see your ID, please?", vi: "Tôi tìm thấy rồi — phòng đôi 3 đêm. Cho tôi xem giấy tờ tùy thân được không?", s: ["Here's my passport.", "Sure. Is breakfast included?"] },
      { en: "Breakfast is included, served from 6:30 to 10 in the restaurant. Anything else I can help with?", vi: "Bữa sáng đã bao gồm, phục vụ từ 6:30 đến 10 giờ ở nhà hàng. Tôi có thể giúp gì thêm không?", s: ["What's the Wi-Fi password?", "Can I get a late check-out?"] },
      { en: "Of course. Here's your key card — room 512. The lifts are on your right. Enjoy your stay!", vi: "Tất nhiên. Đây là thẻ phòng — phòng 512. Thang máy ở bên phải. Chúc bạn lưu trú vui vẻ!", s: ["Thank you so much!", "Thanks. Good night."] }
    ]
  },
  {
    id: "doctor", emoji: "🩺", title: "Đi khám bác sĩ",
    desc: "Mô tả triệu chứng và hỏi bác sĩ về cách điều trị.",
    aiRole: "Bác sĩ (Dr. Patel)", userRole: "Bệnh nhân",
    setting: "A doctor's office at a clinic. The AI is Dr. Patel, a general practitioner. The user is a patient who isn't feeling well.",
    goals: ["Mô tả triệu chứng", "Nói đã bị bao lâu", "Hỏi về thuốc & cách dùng"],
    vocab: ["headache", "sore throat", "fever", "prescription", "twice a day", "allergic to"],
    demo: [
      { en: "Hello, please have a seat. What seems to be the problem today?", vi: "Xin chào, mời ngồi. Hôm nay bạn gặp vấn đề gì?", s: ["I have a bad headache and a sore throat.", "I've been feeling tired and dizzy."] },
      { en: "I see. How long have you had these symptoms?", vi: "Tôi hiểu. Bạn có những triệu chứng này bao lâu rồi?", s: ["For about three days.", "Since last weekend."] },
      { en: "Do you have a fever? And are you allergic to any medication?", vi: "Bạn có sốt không? Bạn có dị ứng với thuốc nào không?", s: ["A little fever at night. No allergies.", "I'm allergic to penicillin."] },
      { en: "It looks like a mild throat infection. I'll prescribe something — take it twice a day after meals.", vi: "Có vẻ là viêm họng nhẹ. Tôi sẽ kê thuốc — uống hai lần một ngày sau bữa ăn.", s: ["How long should I take it?", "Should I stay home from work?"] },
      { en: "Take it for five days and get plenty of rest. Come back if you don't feel better.", vi: "Uống trong 5 ngày và nghỉ ngơi nhiều. Quay lại nếu bạn không thấy khỏe hơn.", s: ["Thank you, doctor.", "Okay, I will. Thanks."] }
    ]
  },
  {
    id: "shopping", emoji: "🛍️", title: "Mua sắm quần áo",
    desc: "Hỏi size, thử đồ, mặc cả và đổi trả hàng.",
    aiRole: "Nhân viên bán hàng (Jake)", userRole: "Khách mua hàng",
    setting: "A clothing store in a shopping mall. The AI is Jake, a shop assistant. The user is a customer looking for a jacket.",
    goals: ["Hỏi tìm sản phẩm", "Hỏi size & màu", "Thử đồ", "Hỏi giảm giá & chính sách đổi trả"],
    vocab: ["fitting room", "size", "too tight / too loose", "on sale", "discount", "refund / exchange"],
    demo: [
      { en: "Hi! Are you looking for anything in particular today?", vi: "Chào bạn! Hôm nay bạn đang tìm món gì đặc biệt không?", s: ["I'm looking for a jacket.", "Just browsing, thanks."] },
      { en: "We have some great jackets over here. What size are you?", vi: "Chúng tôi có vài chiếc áo khoác đẹp ở đây. Bạn mặc size gì?", s: ["Medium, I think.", "Do you have this in black?"] },
      { en: "Here's a medium. The fitting rooms are just behind you if you'd like to try it on.", vi: "Đây là size M. Phòng thử đồ ở ngay sau bạn nếu bạn muốn thử.", s: ["It's a bit tight. Do you have a large?", "It fits well. How much is it?"] },
      { en: "It's $80, but it's 20% off this week, so $64.", vi: "Giá 80 đô, nhưng tuần này giảm 20%, còn 64 đô.", s: ["Can I return it if it doesn't fit?", "Great, I'll take it."] }
    ]
  },
  {
    id: "directions", emoji: "🗺️", title: "Hỏi đường",
    desc: "Bị lạc ở London và hỏi người dân đường đến bảo tàng.",
    aiRole: "Người dân địa phương (Tom)", userRole: "Khách du lịch",
    setting: "A street in central London. The AI is Tom, a friendly local. The user is a lost tourist trying to get to the British Museum.",
    goals: ["Hỏi đường lịch sự", "Hỏi phương tiện đi lại", "Xác nhận lại chỉ dẫn"],
    vocab: ["Excuse me", "turn left / right", "go straight", "the underground / tube", "next to / opposite", "about 10 minutes' walk"],
    demo: [
      { en: "You look a bit lost. Can I help you?", vi: "Trông bạn có vẻ bị lạc. Tôi giúp gì được không?", s: ["Yes, how do I get to the British Museum?", "Excuse me, is there a tube station near here?"] },
      { en: "Sure! Go straight down this road, then turn left at the traffic lights.", vi: "Được chứ! Đi thẳng con đường này, rồi rẽ trái ở đèn giao thông.", s: ["Is it far from here?", "Sorry, could you say that again?"] },
      { en: "It's about a 10-minute walk. Or you can take the tube from Holborn — just one stop.", vi: "Khoảng 10 phút đi bộ. Hoặc bạn có thể đi tàu điện từ Holborn — chỉ một trạm.", s: ["I think I'll walk. Thank you!", "Where can I buy a ticket?"] }
    ]
  },
  {
    id: "smalltalk", emoji: "🎉", title: "Làm quen ở bữa tiệc",
    desc: "Trò chuyện xã giao với người mới quen tại một bữa tiệc.",
    aiRole: "Khách dự tiệc (Olivia)", userRole: "Bạn",
    setting: "A friend's birthday party. The AI is Olivia, a friendly guest the user has just met. Casual small talk about work, hobbies and travel.",
    goals: ["Giới thiệu bản thân", "Nói về công việc/sở thích", "Hỏi lại người kia", "Kết thúc lịch sự"],
    vocab: ["Nice to meet you", "What do you do?", "in my free time", "How do you know…?", "keep in touch", "It was great talking to you"],
    demo: [
      { en: "Hi! I don't think we've met. I'm Olivia — how do you know Sam?", vi: "Chào! Hình như chúng ta chưa gặp nhau. Mình là Olivia — bạn quen Sam thế nào?", s: ["Nice to meet you! We work together.", "Hi Olivia, we went to university together."] },
      { en: "Oh, cool! So what do you do?", vi: "Ồ, hay quá! Vậy bạn làm nghề gì?", s: ["I'm a software developer. How about you?", "I'm a student. I study business."] },
      { en: "That sounds interesting! What do you like to do in your free time?", vi: "Nghe thú vị đấy! Bạn thích làm gì lúc rảnh?", s: ["I love traveling and photography.", "I usually play badminton and watch movies."] },
      { en: "Me too! It was really nice talking to you. Let's keep in touch!", vi: "Mình cũng vậy! Rất vui được nói chuyện với bạn. Giữ liên lạc nhé!", s: ["Sure! Can I have your Instagram?", "Definitely. Enjoy the party!"] }
    ]
  },
  {
    id: "travel", emoji: "🧳", title: "Đặt tour du lịch",
    desc: "Bạn đi du lịch Sydney, ghé quầy thông tin du lịch để hỏi điểm tham quan và đặt một tour trong ngày.",
    aiRole: "Nhân viên tư vấn tour (Chloe)", userRole: "Khách du lịch",
    setting: "A tourist information centre in Sydney, Australia. The AI is Chloe, a cheerful travel agent who sells day tours (Blue Mountains, harbour cruise, Bondi Beach walk, city tour). The user is a tourist visiting Sydney for a few days who wants to find out what to see and book a tour.",
    goals: ["Hỏi điểm tham quan / tour nên đi", "Hỏi lịch trình và giờ đón", "Hỏi giá và những gì đã bao gồm", "Đặt tour và thanh toán"],
    vocab: ["sightseeing", "a day trip", "itinerary", "pick-up / drop-off", "What's included?", "entrance fee", "guided tour", "book / make a reservation", "Is there a discount?", "Do I need to bring anything?"],
    demo: [
      { en: "Hi there, welcome to Sydney! How can I help you today?", vi: "Xin chào, chào mừng đến Sydney! Hôm nay tôi giúp gì được cho bạn?", s: ["I'm here for three days. What should I see?", "Do you have any day trips?"] },
      { en: "Our most popular day trip is the Blue Mountains tour. You'll see waterfalls, the Three Sisters and a wildlife park.", vi: "Tour trong ngày được chọn nhiều nhất là Blue Mountains. Bạn sẽ thấy thác nước, núi Ba Chị Em và một công viên động vật hoang dã.", s: ["That sounds great! What's the itinerary?", "Is there something closer to the city?"] },
      { en: "We pick you up from your hotel at 7:30 a.m. and drop you off at about 6 p.m.", vi: "Chúng tôi đón bạn ở khách sạn lúc 7 giờ 30 sáng và đưa về khoảng 6 giờ chiều.", s: ["How much is it?", "Is lunch included?"] },
      { en: "It's 150 dollars per person. That includes lunch, entrance fees and an English-speaking guide.", vi: "Giá 150 đô mỗi người, đã gồm bữa trưa, vé vào cửa và hướng dẫn viên nói tiếng Anh.", s: ["Is there a discount for students?", "OK, I'd like to book it for tomorrow."] },
      { en: "Great! Can I have your name and hotel, please? You can pay by card or cash.", vi: "Tuyệt! Cho tôi xin tên và khách sạn của bạn nhé. Bạn có thể trả bằng thẻ hoặc tiền mặt.", s: ["My name is Minh, I'm staying at the Park Hotel.", "By card, please. Do I need to bring anything?"] },
      { en: "You're all booked! Bring comfortable shoes and a jacket — it gets cold in the mountains. Enjoy your trip!", vi: "Bạn đã đặt xong! Nhớ mang giày thoải mái và áo khoác — trên núi trời lạnh đấy. Chúc chuyến đi vui vẻ!", s: ["Thank you so much!", "Thanks! See you tomorrow."] }
    ]
  },
  {
    id: "supermarket", emoji: "🛒", title: "Đi siêu thị",
    desc: "Bạn đi chợ ở một siêu thị tại Toronto: tìm hàng, hỏi giá, khuyến mãi, hạn dùng và thanh toán.",
    aiRole: "Nhân viên siêu thị (Mia)", userRole: "Khách mua hàng",
    setting: "A large supermarket in Toronto, Canada. The AI is Mia, a friendly store employee who helps customers find products on the shelves and also works at the checkout. The user is a customer doing their weekly grocery shopping.",
    goals: ["Hỏi chỗ để một món hàng", "Hỏi giá hoặc khuyến mãi", "Hỏi về hàng tươi (hạn dùng, cân ký)", "Thanh toán ở quầy (túi, thẻ thành viên)"],
    vocab: ["aisle", "Where can I find…?", "on sale / buy one, get one free", "best before / expiry date", "a carton of milk / a dozen eggs", "per kilo", "fresh / frozen", "checkout / cashier", "reusable bag", "loyalty card"],
    demo: [
      { en: "Hi there! Can I help you find something today?", vi: "Chào bạn! Hôm nay tôi giúp bạn tìm món gì được không?", s: ["Yes, where can I find the milk?", "Excuse me, where is the rice?"] },
      { en: "The milk is in aisle 7, next to the cheese and yogurt.", vi: "Sữa ở dãy số 7, cạnh phô mai và sữa chua.", s: ["Thanks! Is anything on sale this week?", "Do you have lactose-free milk?"] },
      { en: "Yes! Strawberries are buy one, get one free, and chicken is 20% off today.", vi: "Có! Dâu tây mua một tặng một, còn thịt gà hôm nay giảm 20%.", s: ["Great! How much are the apples per kilo?", "Are these strawberries fresh today?"] },
      { en: "The apples are 4 dollars per kilo. You can weigh them on the scale over there.", vi: "Táo giá 4 đô một ký. Bạn có thể cân ở cái cân đằng kia.", s: ["What's the best before date on this bread?", "OK, thank you. I'm ready to pay."] },
      { en: "Your total is 38 dollars and 50 cents. Do you have a loyalty card? And do you need a bag?", vi: "Tổng cộng 38 đô 50. Bạn có thẻ thành viên không? Bạn có cần túi không?", s: ["No card. I brought my own bag.", "Yes, here's my card. Can I pay by card?"] },
      { en: "All done! Here's your receipt. Have a great day!", vi: "Xong rồi! Hoá đơn của bạn đây. Chúc bạn một ngày tốt lành!", s: ["Thank you, you too!", "Thanks for your help!"] }
    ]
  },
  {
    id: "dentist", emoji: "🦷", title: "Đi khám nha sĩ",
    desc: "Bạn bị đau răng và đến phòng khám nha khoa: mô tả chỗ đau, nghe nha sĩ giải thích, hỏi chi phí và hẹn lịch.",
    aiRole: "Nha sĩ (Dr. Kim)", userRole: "Bệnh nhân",
    setting: "A dental clinic in Seattle. The AI is Dr. Kim, a gentle and patient dentist. The user is a patient who has had a toothache for a few days and has come for a check-up. The dentist asks about the pain, examines the teeth, explains the problem (for example a cavity that needs a filling), and talks about cost and the next appointment.",
    goals: ["Mô tả chỗ đau răng", "Nói mức độ đau, ê buốt khi nào", "Hỏi về cách điều trị và chi phí", "Đặt lịch hẹn tái khám"],
    vocab: ["toothache", "cavity / filling", "sensitive to cold / hot", "my gums are bleeding", "check-up / cleaning", "wisdom tooth", "numb / anesthetic", "X-ray", "Will it hurt?", "follow-up appointment"],
    demo: [
      { en: "Hello, please have a seat. What brings you in today?", vi: "Xin chào, mời bạn ngồi. Hôm nay bạn đến khám vì sao?", s: ["I have a toothache on the left side.", "One of my teeth hurts when I eat."] },
      { en: "I'm sorry to hear that. How long has it been hurting? Is it sensitive to hot or cold?", vi: "Tiếc quá. Bạn đau bao lâu rồi? Răng có ê khi ăn đồ nóng hay lạnh không?", s: ["About three days. It hurts when I drink cold water.", "Since last week. It hurts at night."] },
      { en: "Let me take a look. Open wide, please... I can see a small cavity. We'll take an X-ray to check.", vi: "Để tôi xem. Bạn há miệng to nhé... Tôi thấy một lỗ sâu nhỏ. Chúng ta sẽ chụp X-quang để kiểm tra.", s: ["Is it serious?", "What do I need to do?"] },
      { en: "Don't worry, it's not serious. You need a filling. I'll numb the area first, so it won't hurt.", vi: "Đừng lo, không nghiêm trọng. Bạn cần trám răng. Tôi sẽ gây tê trước nên sẽ không đau.", s: ["How much does a filling cost?", "How long will it take?"] },
      { en: "It's about 150 dollars and takes around 30 minutes. We can do it today or book another day.", vi: "Khoảng 150 đô và mất khoảng 30 phút. Chúng ta có thể làm hôm nay hoặc hẹn ngày khác.", s: ["Let's do it today, please.", "Can I book an appointment for next week?"] },
      { en: "Sure. Please brush twice a day and come back in six months for a check-up and cleaning.", vi: "Được. Bạn nhớ đánh răng hai lần mỗi ngày và quay lại sau sáu tháng để khám và cạo vôi răng nhé.", s: ["Thank you, doctor.", "Thanks! See you in six months."] }
    ]
  }
];
