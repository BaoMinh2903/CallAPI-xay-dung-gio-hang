import Carousel from 'react-bootstrap/Carousel';

function Home() {
  return (
    <div>
      <Carousel>
        <Carousel.Item>
          <img
            src="https://www.worldanimalprotection.org/cdn-cgi/image/width=1920,format=auto/globalassets/images/elephants/1033551-elephant.jpg"
            width={"100%"}
          />
        </Carousel.Item>
        <Carousel.Item>
          <img
            src="https://www.worldanimalprotection.org/cdn-cgi/image/width=1920,format=auto/globalassets/images/elephants/1033551-elephant.jpg"
            width={"100%"}
          />
        </Carousel.Item>
        <Carousel.Item>
          <img
            src="https://www.worldanimalprotection.org/cdn-cgi/image/width=1920,format=auto/globalassets/images/elephants/1033551-elephant.jpg"
            width={"100%"}
          />
        </Carousel.Item>
      </Carousel>
    </div>
  );
}

export default Home;
